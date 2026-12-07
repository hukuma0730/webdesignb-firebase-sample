import { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  Button,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

export default function AuthDialog({ open, onClose, onError }) {
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') || '').trim();
    const password = String(form.get('password') || '');
    const displayName = String(form.get('displayName') || '').trim();
    if (registering && !displayName) {
      onError(new Error('ユーザー名を入力してください。'));
      return;
    }
    setBusy(true);
    try {
      if (registering) {
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(credential.user, { displayName });
        await setDoc(doc(db, 'users', credential.user.uid), { displayName, bio: '' });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      onClose();
    } catch (error) {
      onError(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{registering ? '俺たちのゲームルームに登録' : 'おかえりなさい'}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {registering ? 'ゲーム仲間とつながるアカウントを作成しましょう。' : 'ログインして仲間とゲームを楽しもう。'}
        </Typography>
        <Stack component="form" spacing={2} onSubmit={submit}>
          {registering && <TextField name="displayName" label="ユーザー名" required fullWidth inputProps={{ maxLength: 40 }} />}
          <TextField name="email" label="メールアドレス" type="email" required fullWidth autoComplete="email" />
          <TextField name="password" label="パスワード（6文字以上）" type="password" required fullWidth inputProps={{ minLength: 6 }} autoComplete={registering ? 'new-password' : 'current-password'} />
          <Button type="submit" className="primary-button" disabled={busy} fullWidth>{busy ? '処理中...' : registering ? 'アカウントを作成' : 'ログイン'}</Button>
          <Button onClick={() => setRegistering((value) => !value)}>{registering ? 'すでにアカウントをお持ちの方' : '新しくアカウントを作成'}</Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
