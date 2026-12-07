import { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import SportsEsportsRoundedIcon from '@mui/icons-material/SportsEsportsRounded';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import LoginRoundedIcon from '@mui/icons-material/LoginRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { onAuthStateChanged, signOut, updateProfile } from 'firebase/auth';
import { auth, db } from './firebase';
import AuthDialog from './components/AuthDialog';
import PostCard from './components/PostCard';
import RecruitmentCard from './components/RecruitmentCard';
import './App.css';

const popularGames = ['VALORANT', 'Apex Legends', 'Minecraft', '原神', 'スプラトゥーン3'];

function getErrorMessage(error) {
  if (error?.code === 'permission-denied') return 'Firestoreの権限がありません。セキュリティルールを確認してください。';
  if (error?.code === 'unavailable') return 'Firebaseに接続できません。ネットワークを確認してください。';
  return error?.message || '処理に失敗しました。時間をおいて再度お試しください。';
}

function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [posts, setPosts] = useState([]);
  const [recruitments, setRecruitments] = useState([]);
  const [view, setView] = useState('home');
  const [gameFilter, setGameFilter] = useState('');
  const [search, setSearch] = useState('');
  const [postText, setPostText] = useState('');
  const [postGame, setPostGame] = useState('');
  const [playStyle, setPlayStyle] = useState('エンジョイ');
  const [voiceChat, setVoiceChat] = useState('yes');
  const [createRecruitment, setCreateRecruitment] = useState(false);
  const [editProfile, setEditProfile] = useState(false);
  const [authDialog, setAuthDialog] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const displayName = profile?.displayName || user?.displayName || 'ゲーマー';

  useEffect(() => {
    let unsubscribeProfile = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setProfile(null);
        return;
      }

      unsubscribeProfile = onSnapshot(
        doc(db, 'users', currentUser.uid),
        (snapshot) => {
          setProfile(snapshot.exists() ? snapshot.data() : {
            displayName: currentUser.displayName || 'ゲーマー',
            bio: ''
          });
        },
        (error) => {
          setNotice(getErrorMessage(error));
        }
      );
    });

    return () => {
      if (unsubscribeProfile) unsubscribeProfile();
      unsubscribeAuth();
    };
  }, []);

  useEffect(() => {
    const postsQuery = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(100));
    return onSnapshot(postsQuery, (snapshot) => {
      setPosts(snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data({ serverTimestamps: 'estimate' })
      })));
    }, (error) => {
      console.error('タイムラインの取得に失敗しました:', error);
      setNotice(`タイムラインの取得に失敗しました: ${getErrorMessage(error)}`);
    });
  }, []);

  useEffect(() => {
    const recruitmentQuery = query(collection(db, 'recruitments'), orderBy('createdAt', 'desc'), limit(100));
    return onSnapshot(recruitmentQuery, (snapshot) => {
      setRecruitments(snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data({ serverTimestamps: 'estimate' })
      })));
    }, (error) => setNotice(getErrorMessage(error)));
  }, []);

  const visiblePosts = useMemo(() => posts.filter((post) => {
    if (view === 'profile' && post.uid !== user?.uid) return false;
    if (gameFilter && post.gameTitle !== gameFilter) return false;
    const term = search.trim().toLocaleLowerCase();
    return !term || `${post.text} ${post.gameTitle} ${post.displayName}`.toLocaleLowerCase().includes(term);
  }), [posts, view, user, gameFilter, search]);

  const visibleRecruitments = useMemo(() => recruitments.filter((recruitment) => {
    if (view === 'profile' && recruitment.uid !== user?.uid) return false;
    if (gameFilter && recruitment.gameTitle !== gameFilter) return false;
    const term = search.trim().toLocaleLowerCase();
    return (!term || `${recruitment.title} ${recruitment.description} ${recruitment.gameTitle} ${recruitment.displayName}`.toLocaleLowerCase().includes(term));
  }), [recruitments, view, user, gameFilter, search]);

  const navigate = (nextView) => {
    setView(nextView);
    if (nextView === 'recruitments') setGameFilter('');
  };

  const submitPost = async (event) => {
    event.preventDefault();
    if (!user) {
      setAuthDialog(true);
      return;
    }
    const text = postText.trim();
    const gameTitle = postGame.trim();
    if (!text || !gameTitle) {
      setNotice('ゲームタイトルと投稿内容を入力してください。');
      return;
    }
    setBusy(true);
    try {
      await addDoc(collection(db, 'posts'), {
        uid: user.uid,
        displayName,
        gameTitle,
        text,
        likesCount: 0,
        createdAt: serverTimestamp()
      });
      setPostText('');
      setPostGame('');
      setNotice('投稿しました。');
    } catch (error) {
      console.error('投稿に失敗しました:', error);
      setNotice(`投稿に失敗しました: ${getErrorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };

  const saveRecruitment = async (event) => {
    event.preventDefault();
    if (!user) {
      setAuthDialog(true);
      return;
    }
    const form = new FormData(event.currentTarget);
    const gameTitle = String(form.get('gameTitle') || '').trim();
    const title = String(form.get('title') || '').trim();
    const description = String(form.get('description') || '').trim();
    const maxParticipants = Number(form.get('maxParticipants'));
    const scheduledAt = String(form.get('scheduledAt') || '');
    const scheduledDate = new Date(scheduledAt);
    if (!gameTitle || !title || !description || Number.isNaN(scheduledDate.getTime()) || !playStyle || !Number.isInteger(maxParticipants) || maxParticipants < 2 || maxParticipants > 20) {
      setNotice('必須項目を入力してください（募集人数は2〜20人）。');
      return;
    }
    setBusy(true);
    try {
      await addDoc(collection(db, 'recruitments'), {
        uid: user.uid,
        displayName,
        gameTitle,
        title,
        description,
        maxParticipants,
        scheduledAt: scheduledDate.toISOString(),
        voiceChat: voiceChat === 'yes',
        playStyle,
        participantCount: 1,
        status: 'open',
        createdAt: serverTimestamp()
      });
      setCreateRecruitment(false);
      setNotice('募集を作成しました。');
    } catch (error) {
      setNotice(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const joinRecruitment = async (recruitment) => {
    if (!user) {
      setAuthDialog(true);
      return;
    }
    try {
      await runTransaction(db, async (transaction) => {
        const reference = doc(db, 'recruitments', recruitment.id);
        const participantReference = doc(db, 'recruitments', recruitment.id, 'participants', user.uid);
        const snapshot = await transaction.get(reference);
        if (!snapshot.exists()) throw new Error('この募集は削除されています。');
        const participantSnapshot = await transaction.get(participantReference);
        const current = snapshot.data();
        if (current.status !== 'open') throw new Error('この募集は締め切られています。');
        if (participantSnapshot.exists()) throw new Error('すでに参加しています。');
        if (current.participantCount >= current.maxParticipants) throw new Error('募集人数に達しました。');
        const participantCount = current.participantCount + 1;
        transaction.update(reference, {
          participantCount,
          ...(participantCount === current.maxParticipants ? { status: 'closed' } : {})
        });
        transaction.set(participantReference, { createdAt: serverTimestamp() });
      });
      setNotice('募集に参加しました。');
    } catch (error) {
      setNotice(error.message || getErrorMessage(error));
    }
  };

  const leaveRecruitment = async (recruitment) => {
    if (!user) return;
    try {
      await runTransaction(db, async (transaction) => {
        const reference = doc(db, 'recruitments', recruitment.id);
        const participantReference = doc(db, 'recruitments', recruitment.id, 'participants', user.uid);
        const snapshot = await transaction.get(reference);
        if (!snapshot.exists()) throw new Error('この募集は削除されています。');
        const participantSnapshot = await transaction.get(participantReference);
        const current = snapshot.data();
        if (current.uid === user.uid) throw new Error('募集者は参加を取り消せません。募集を終了してください。');
        if (!participantSnapshot.exists()) throw new Error('この募集には参加していません。');
        transaction.update(reference, {
          participantCount: current.participantCount - 1
        });
        transaction.delete(participantReference);
      });
      setNotice('参加を取り消しました。');
    } catch (error) {
      setNotice(error.message || getErrorMessage(error));
    }
  };

  const closeRecruitment = async (recruitment) => {
    try {
      await updateDoc(doc(db, 'recruitments', recruitment.id), { status: 'closed' });
      setNotice('募集を終了しました。');
    } catch (error) {
      setNotice(getErrorMessage(error));
    }
  };

  const deleteRecruitment = async (recruitment) => {
    try {
      await deleteDoc(doc(db, 'recruitments', recruitment.id));
      setNotice('募集を削除しました。');
    } catch (error) {
      setNotice(getErrorMessage(error));
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nextProfile = {
      displayName: String(form.get('displayName') || '').trim(),
      bio: String(form.get('bio') || '').trim()
    };
    if (!nextProfile.displayName) {
      setNotice('ユーザー名を入力してください。');
      return;
    }
    try {
      await setDoc(doc(db, 'users', user.uid), nextProfile, { merge: true });
      await updateProfile(user, { displayName: nextProfile.displayName });
      setProfile(nextProfile);
      setEditProfile(false);
      setNotice('プロフィールを更新しました。');
    } catch (error) {
      setNotice(getErrorMessage(error));
    }
  };

  const shownRecruitments = view === 'home' ? visibleRecruitments.slice(0, 3) : visibleRecruitments;
  const showPosts = view !== 'recruitments';
  const showRecruitments = view !== 'home' || visibleRecruitments.length > 0;

  return (
    <Box className="app-shell">
      <Box className="layout">
        <Box component="aside" className="left-rail">
          <Box className="brand">
            <Box className="brand-mark"><SportsEsportsRoundedIcon /></Box>
            <Typography variant="h6">俺たちの<span>ゲームルーム</span></Typography>
          </Box>
          <Stack className="main-nav" spacing={1}>
            <Button className={view === 'home' ? 'nav-item active' : 'nav-item'} startIcon={<HomeRoundedIcon />} onClick={() => navigate('home')}>ホーム</Button>
            <Button className={view === 'recruitments' ? 'nav-item active' : 'nav-item'} startIcon={<GroupsRoundedIcon />} onClick={() => navigate('recruitments')}>ゲーム募集</Button>
            <Button className={view === 'profile' ? 'nav-item active' : 'nav-item'} startIcon={<PersonRoundedIcon />} onClick={() => user ? navigate('profile') : setAuthDialog(true)}>プロフィール</Button>
          </Stack>
          <Button className="primary-button side-action" startIcon={<AddRoundedIcon />} onClick={() => user ? setCreateRecruitment(true) : setAuthDialog(true)}>メンバーを募集</Button>
          <Box className="left-spacer" />
          {user ? (
            <Box className="account-row">
              <Avatar className="user-avatar">{displayName.slice(0, 1)}</Avatar>
              <Box className="account-copy">
                <Typography variant="body2" fontWeight={700}>{displayName}</Typography>
                <Typography variant="caption" color="text.secondary">オンラインでプレイ中</Typography>
              </Box>
              <IconButton aria-label="ログアウト" onClick={() => signOut(auth).catch((error) => setNotice(getErrorMessage(error)))}><LogoutRoundedIcon /></IconButton>
            </Box>
          ) : (
            <Button className="login-button" startIcon={<LoginRoundedIcon />} onClick={() => setAuthDialog(true)}>ログイン / 新規登録</Button>
          )}
        </Box>

        <Box component="main" className="main-column">
          <Box className="mobile-header">
            <Box className="brand-mark"><SportsEsportsRoundedIcon /></Box>
            <Typography variant="h6">俺たちの<span>ゲームルーム</span></Typography>
          {user ? (
            <IconButton aria-label="ログアウト" onClick={() => signOut(auth).catch((error) => setNotice(getErrorMessage(error)))}>
              <LogoutRoundedIcon />
            </IconButton>
          ) : (
            <IconButton aria-label="ログイン" onClick={() => setAuthDialog(true)}><LoginRoundedIcon /></IconButton>
          )}
          </Box>
          <Box className="page-heading">
            <Box>
              <Typography variant="h5" fontWeight={800}>
                {view === 'home' ? 'ホーム' : view === 'recruitments' ? 'ゲーム募集' : 'マイプロフィール'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {view === 'recruitments' ? '一緒に遊ぶ仲間を見つけよう' : view === 'profile' ? 'あなたの投稿と募集' : 'ゲームの話題でつながろう'}
              </Typography>
            </Box>
            <Box className="mobile-search">
              <TextField size="small" aria-label="検索" placeholder="検索..." value={search} onChange={(event) => setSearch(event.target.value)} InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment> }} />
            </Box>
          </Box>

          {view === 'profile' && user && (
            <Box className="profile-summary panel">
              <Avatar className="profile-avatar">{displayName.slice(0, 1)}</Avatar>
              <Box className="profile-info">
                <Typography variant="h6" fontWeight={800}>{displayName}</Typography>
                <Typography variant="body2" color="text.secondary">{profile?.bio || 'プロフィールを編集して、好きなゲームやプレイスタイルを紹介しましょう。'}</Typography>
              </Box>
              <Button variant="outlined" startIcon={<EditRoundedIcon />} onClick={() => setEditProfile(true)}>編集</Button>
            </Box>
          )}

          {view === 'profile' && !user && (
            <Box className="empty-state panel">
              <PersonRoundedIcon />
              <Typography variant="h6">ログインしてプロフィールを表示</Typography>
              <Button className="primary-button" onClick={() => setAuthDialog(true)}>ログイン / 新規登録</Button>
            </Box>
          )}

          {showPosts && view === 'home' && (
            <Box component="form" className="compose panel" onSubmit={submitPost}>
              <Avatar className="user-avatar">{user ? displayName.slice(0, 1) : '?'}</Avatar>
              <Box className="compose-content">
                <TextField
                  variant="standard"
                  placeholder={user ? '最近プレイしたゲームについてシェアしよう...' : '投稿するにはログインしてください'}
                  multiline
                  minRows={2}
                  maxRows={5}
                  value={postText}
                  onChange={(event) => setPostText(event.target.value)}
                  disabled={!user}
                  inputProps={{ maxLength: 500 }}
                  fullWidth
                />
                <Box className="compose-footer">
                  <TextField size="small" placeholder="ゲームタイトル" value={postGame} onChange={(event) => setPostGame(event.target.value)} disabled={!user} />
                  <Typography variant="caption" color="text.secondary">{postText.length}/500</Typography>
                  <Button type="submit" className="primary-button" disabled={busy || !user || !postText.trim() || !postGame.trim()}>{busy ? <CircularProgress size={18} /> : '投稿する'}</Button>
                </Box>
              </Box>
            </Box>
          )}

          {view === 'home' && (
            <Box className="feed-tabs">
              <Button className="selected-tab">おすすめ</Button>
              <Button onClick={() => navigate('recruitments')}>募集中</Button>
            </Box>
          )}

          {showRecruitments && (view === 'recruitments' || (view === 'profile' && user)) && (
            <Box className="section-heading">
              <Typography variant="h6" fontWeight={800}>{view === 'profile' ? '自分の募集' : '募集中のパーティー'}</Typography>
              {view === 'recruitments' && <Button className="primary-button compact-button" startIcon={<AddRoundedIcon />} onClick={() => user ? setCreateRecruitment(true) : setAuthDialog(true)}>募集を作成</Button>}
            </Box>
          )}
          {showRecruitments && (view === 'recruitments' || (view === 'profile' && user)) && (
            <Stack spacing={1.5} className="recruitment-list">
              {shownRecruitments.map((recruitment) => (
                <RecruitmentCard
                  key={recruitment.id}
                  recruitment={recruitment}
                  currentUid={user?.uid}
                  onJoin={() => joinRecruitment(recruitment)}
                  onLeave={() => leaveRecruitment(recruitment)}
                  onClose={() => closeRecruitment(recruitment)}
                  onDelete={() => deleteRecruitment(recruitment)}
                  onNotice={setNotice}
                />
              ))}
              {shownRecruitments.length === 0 && <Box className="empty-state panel"><GroupsRoundedIcon /><Typography>条件に合う募集はまだありません。</Typography></Box>}
            </Stack>
          )}

          {showPosts && (
            <>
              {(view === 'profile') && <Box className="section-heading posts-heading"><Typography variant="h6" fontWeight={800}>自分の投稿</Typography></Box>}
              <Stack className="post-list">
                {visiblePosts.map((post) => <PostCard key={post.id} post={post} currentUser={user} currentDisplayName={displayName} onNotice={setNotice} onDelete={async () => {
                  try {
                    await deleteDoc(doc(db, 'posts', post.id));
                    setNotice('投稿を削除しました。');
                  } catch (error) {
                    setNotice(getErrorMessage(error));
                  }
                }} />)}
                {visiblePosts.length === 0 && (
                  <Box className="empty-state panel">
                    <SportsEsportsRoundedIcon />
                    <Typography>{view === 'profile' ? 'まだ投稿がありません。' : '投稿が見つかりませんでした。'}</Typography>
                  </Box>
                )}
              </Stack>
            </>
          )}
        </Box>

        <Box component="aside" className="right-rail">
          <TextField className="search-field" placeholder="キーワードを検索" value={search} onChange={(event) => setSearch(event.target.value)} InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment> }} />
          <Box className="side-panel">
            <Box className="side-panel-heading"><Typography variant="subtitle1" fontWeight={800}>人気のゲーム</Typography><TrendingUpRoundedIcon /></Box>
            <Stack className="game-list">
              {popularGames.map((game, index) => (
                <Button key={game} className={gameFilter === game ? 'game-row game-selected' : 'game-row'} onClick={() => { setGameFilter(gameFilter === game ? '' : game); setView('home'); }}>
                  <Box className={`game-number number-${index + 1}`}>{String(index + 1).padStart(2, '0')}</Box>
                  <Box className="game-row-copy"><Typography variant="body2" fontWeight={700}>{game}</Typography><Typography variant="caption" color="text.secondary">投稿・募集を見る</Typography></Box>
                  {gameFilter === game && <Chip size="small" label="選択中" />}
                </Button>
              ))}
            </Stack>
          </Box>
          <Box className="side-panel callout-panel">
            <Box className="callout-icon"><GroupsRoundedIcon /></Box>
            <Typography variant="subtitle1" fontWeight={800}>一緒にプレイしよう</Typography>
            <Typography variant="body2" color="text.secondary">気の合う仲間を見つけて、次のゲームをもっと楽しもう。</Typography>
            <Button className="primary-button" fullWidth onClick={() => user ? setCreateRecruitment(true) : setAuthDialog(true)}>募集をはじめる</Button>
          </Box>
          <Typography className="footer-note">俺たちのゲームルーム · ゲーム仲間とつながる場所</Typography>
        </Box>
      </Box>

      <Box className="mobile-nav">
        <IconButton aria-label="ホーム" onClick={() => navigate('home')}><HomeRoundedIcon /></IconButton>
        <IconButton aria-label="ゲーム募集" onClick={() => navigate('recruitments')}><GroupsRoundedIcon /></IconButton>
        <IconButton aria-label="プロフィール" onClick={() => user ? navigate('profile') : setAuthDialog(true)}><PersonRoundedIcon /></IconButton>
      </Box>

      <Dialog open={createRecruitment} onClose={() => setCreateRecruitment(false)} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={saveRecruitment}>
          <DialogTitle>一緒に遊ぶメンバーを募集</DialogTitle>
          <DialogContent className="dialog-form">
            <TextField name="gameTitle" label="ゲームタイトル" required fullWidth />
            <TextField name="title" label="募集タイトル" required fullWidth inputProps={{ maxLength: 80 }} />
            <TextField name="description" label="募集内容" required fullWidth multiline minRows={3} inputProps={{ maxLength: 500 }} />
            <Box className="form-grid">
              <Box className="form-labeled-field">
                <Typography component="label" htmlFor="max-participants" className="form-field-label">募集人数（自分を含む）</Typography>
                <TextField id="max-participants" name="maxParticipants" type="number" defaultValue={4} required fullWidth inputProps={{ min: 2, max: 20 }} />
              </Box>
              <Box className="form-labeled-field">
                <Typography component="label" htmlFor="scheduled-at" className="form-field-label">プレイ予定日時</Typography>
                <TextField id="scheduled-at" name="scheduledAt" type="datetime-local" required fullWidth />
              </Box>
            </Box>
            <Box className="form-grid">
              <TextField name="playStyle" label="プレイスタイル" select value={playStyle} onChange={(event) => setPlayStyle(event.target.value)}>
                <MenuItem value="初心者歓迎">初心者歓迎</MenuItem><MenuItem value="エンジョイ">エンジョイ</MenuItem><MenuItem value="ガチ">ガチ</MenuItem><MenuItem value="ランク">ランク</MenuItem><MenuItem value="その他">その他</MenuItem>
              </TextField>
              <TextField name="voiceChat" label="ボイスチャット" select value={voiceChat} onChange={(event) => setVoiceChat(event.target.value)}>
                <MenuItem value="yes">あり</MenuItem><MenuItem value="no">なし</MenuItem>
              </TextField>
            </Box>
          </DialogContent>
          <DialogActions><Button onClick={() => setCreateRecruitment(false)}>キャンセル</Button><Button type="submit" className="primary-button" disabled={busy}>募集を作成</Button></DialogActions>
        </Box>
      </Dialog>

      <Dialog open={editProfile} onClose={() => setEditProfile(false)} fullWidth maxWidth="xs">
        <Box component="form" onSubmit={saveProfile}>
          <DialogTitle>プロフィールを編集</DialogTitle>
          <DialogContent className="dialog-form">
            <TextField name="displayName" label="ユーザー名" defaultValue={displayName} required fullWidth inputProps={{ maxLength: 40 }} />
            <TextField name="bio" label="自己紹介" defaultValue={profile?.bio || ''} fullWidth multiline minRows={3} inputProps={{ maxLength: 200 }} />
          </DialogContent>
          <DialogActions><Button onClick={() => setEditProfile(false)}>キャンセル</Button><Button type="submit" className="primary-button">保存</Button></DialogActions>
        </Box>
      </Dialog>

      <AuthDialog open={authDialog} onClose={() => setAuthDialog(false)} onError={(error) => setNotice(getErrorMessage(error))} />
      <Snackbar open={Boolean(notice)} autoHideDuration={4500} onClose={() => setNotice('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={notice.includes('失敗') || notice.includes('ありません') || notice.includes('権限') || notice.includes('エラー') || notice.includes('すでに') || notice.includes('締め切られ') || notice.includes('人数に達') || notice.includes('取り消せません') || /error|permission|denied/i.test(notice) ? 'error' : 'success'} onClose={() => setNotice('')} variant="filled">{notice}</Alert>
      </Snackbar>
      {!authReady && <Box className="loading-screen"><CircularProgress /></Box>}
    </Box>
  );
}

export default App;
