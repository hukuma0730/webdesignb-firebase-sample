
import { useEffect, useState } from 'react';
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';

import { db } from '../firebase';
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  Stack
} from '@mui/material';

export default function Reviews() {
  const [text, setText] = useState('');
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    const q = query(
      collection(db, 'reviews'),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setReviews(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data({ serverTimestamps: 'estimate' })
        }))
      );
    });

    return unsubscribe;
  }, []);

  const handleSubmit = async () => {
    if (text.trim() === '') return;

    try {
      await addDoc(collection(db, 'reviews'), {
        text: text,
        createdAt: serverTimestamp()
      });
      setText('');
    } catch (error) {
      alert('投稿できませんでした（' + error.code + '）');
    }
  };

  return (
    <Box sx={{ maxWidth: 700, mx: 'auto', my: 4 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        お客さまの声
      </Typography>

      <Stack spacing={2}>
        <TextField
          label="コメントを入力"
          multiline
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          inputProps={{ maxLength: 140 }}
          fullWidth
        />

        <Button variant="contained" onClick={handleSubmit}>
          投稿
        </Button>

        {reviews.map((review) => (
          <Paper key={review.id} sx={{ p: 2 }}>
            <Typography sx={{ whiteSpace: 'pre-wrap' }}>
              {review.text}
            </Typography>
          </Paper>
        ))}
      </Stack>
    </Box>
  );
}
