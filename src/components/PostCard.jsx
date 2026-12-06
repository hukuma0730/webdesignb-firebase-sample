import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp
} from 'firebase/firestore';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import { db } from '../firebase';

function formatDate(value) {
  const date = value?.toDate ? value.toDate() : value instanceof Date ? value : null;
  if (!date) return 'たった今';
  return new Intl.DateTimeFormat('ja-JP', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
}

export default function PostCard({ post, currentUser, currentDisplayName, onDelete, onNotice }) {
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  useEffect(() => {
    setLiked(false);
    if (!currentUser) return undefined;
    return onSnapshot(doc(db, 'posts', post.id, 'likes', currentUser.uid), (snapshot) => {
      setLiked(snapshot.exists());
    }, (error) => onNotice(error.message));
  }, [currentUser, post.id, onNotice]);

  useEffect(() => {
    if (!showComments) return undefined;
    const commentsQuery = query(collection(db, 'posts', post.id, 'comments'), orderBy('createdAt', 'asc'));
    return onSnapshot(commentsQuery, (snapshot) => {
      setComments(snapshot.docs.map((item) => ({ id: item.id, ...item.data({ serverTimestamps: 'estimate' }) })));
    }, (error) => onNotice(error.message));
  }, [showComments, post.id, onNotice]);

  const toggleLike = async () => {
    if (!currentUser) {
      onNotice('いいねするにはログインしてください。');
      return;
    }
    try {
      await runTransaction(db, async (transaction) => {
        const postRef = doc(db, 'posts', post.id);
        const likeRef = doc(db, 'posts', post.id, 'likes', currentUser.uid);
        const postSnapshot = await transaction.get(postRef);
        const likeSnapshot = await transaction.get(likeRef);
        if (!postSnapshot.exists()) throw new Error('この投稿は削除されています。');
        const likesCount = postSnapshot.data().likesCount || 0;
        if (likeSnapshot.exists()) {
          if (likesCount < 1) throw new Error('いいね数を確認できません。');
          transaction.delete(likeRef);
          transaction.update(postRef, { likesCount: likesCount - 1 });
        } else {
          transaction.set(likeRef, { createdAt: serverTimestamp() });
          transaction.update(postRef, { likesCount: likesCount + 1 });
        }
      });
    } catch (error) {
      onNotice(error.message);
    }
  };

  const submitComment = async (event) => {
    event.preventDefault();
    if (!currentUser) {
      onNotice('コメントするにはログインしてください。');
      return;
    }
    const text = commentText.trim();
    if (!text) return;
    try {
      await addDoc(collection(db, 'posts', post.id, 'comments'), {
        uid: currentUser.uid,
        displayName: currentDisplayName,
        text,
        createdAt: serverTimestamp()
      });
      setCommentText('');
    } catch (error) {
      onNotice(error.message);
    }
  };

  return (
    <Card className="post-card panel" elevation={0}>
      <CardContent>
        <Box className="post-top">
          <Avatar className="user-avatar">{post.displayName?.slice(0, 1) || 'P'}</Avatar>
          <Box className="post-author">
            <Typography variant="body2" fontWeight={800}>{post.displayName || 'ゲーマー'}</Typography>
            <Typography variant="caption" color="text.secondary">{formatDate(post.createdAt)}</Typography>
          </Box>
          {currentUser?.uid === post.uid && <IconButton aria-label="投稿を削除" size="small" onClick={onDelete}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton>}
        </Box>
        <Chip className="game-chip" size="small" icon={<span className="chip-dot" />} label={post.gameTitle} />
        <Typography className="post-text" variant="body1">{post.text}</Typography>
        <Stack direction="row" spacing={1} className="post-actions">
          <Button className={liked ? 'post-action liked' : 'post-action'} startIcon={liked ? <FavoriteRoundedIcon /> : <FavoriteBorderRoundedIcon />} onClick={toggleLike}>{post.likesCount || 0}</Button>
          <Button className="post-action" startIcon={<ChatBubbleOutlineRoundedIcon />} onClick={() => setShowComments((value) => !value)}>{comments.length || 'コメント'}</Button>
        </Stack>
        {showComments && (
          <Box className="comments-area">
            {comments.map((comment) => (
              <Box key={comment.id} className="comment-row">
                <Avatar className="comment-avatar">{comment.displayName?.slice(0, 1) || 'G'}</Avatar>
                <Box><Typography variant="caption" fontWeight={700}>{comment.displayName || 'ゲーマー'}</Typography><Typography variant="body2">{comment.text}</Typography></Box>
                {currentUser?.uid === comment.uid && <IconButton size="small" aria-label="コメントを削除" onClick={async () => {
                  try {
                    await deleteDoc(doc(db, 'posts', post.id, 'comments', comment.id));
                  } catch (error) {
                    onNotice(error.message);
                  }
                }}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton>}
              </Box>
            ))}
            {currentUser ? (
              <Box component="form" className="comment-form" onSubmit={submitComment}>
                <TextField size="small" placeholder="コメントを入力..." value={commentText} onChange={(event) => setCommentText(event.target.value)} fullWidth inputProps={{ maxLength: 300 }} />
                <Button type="submit" disabled={!commentText.trim()}>送信</Button>
              </Box>
            ) : <Typography variant="caption" color="text.secondary">コメントするにはログインしてください。</Typography>}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
