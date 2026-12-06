import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  LinearProgress,
  Stack,
  Typography
} from '@mui/material';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import HeadsetMicRoundedIcon from '@mui/icons-material/HeadsetMicRounded';
import PersonAddAltRoundedIcon from '@mui/icons-material/PersonAddAltRounded';
import PersonRemoveAlt1RoundedIcon from '@mui/icons-material/PersonRemoveAlt1Rounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { db } from '../firebase';

function formatSchedule(value) {
  if (!value) return '日時未設定';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('ja-JP', { month: 'short', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(date);
}

export default function RecruitmentCard({ recruitment, currentUid, onJoin, onLeave, onClose, onDelete, onNotice }) {
  const [joined, setJoined] = useState(false);
  const count = recruitment.participantCount || 0;
  const owner = currentUid === recruitment.uid;
  const full = count >= recruitment.maxParticipants;
  const open = recruitment.status === 'open' && !full;

  useEffect(() => {
    setJoined(false);
    if (!currentUid) return undefined;
    return onSnapshot(
      doc(db, 'recruitments', recruitment.id, 'participants', currentUid),
      (snapshot) => setJoined(snapshot.exists()),
      (error) => onNotice(error.message)
    );
  }, [currentUid, onNotice, recruitment.id]);

  return (
    <Card className="recruitment-card panel" elevation={0}>
      <CardContent>
        <Box className="recruitment-card-top">
          <Box>
            <Chip className="game-chip" size="small" label={recruitment.gameTitle} />
            <Typography variant="h6" className="recruitment-title">{recruitment.title}</Typography>
          </Box>
          {recruitment.status === 'closed' || full
            ? <Chip className="closed-chip" size="small" label={full ? '定員' : '終了'} />
            : <Chip className="open-chip" size="small" label="募集中" />}
        </Box>
        <Typography variant="body2" color="text.secondary" className="recruitment-description">{recruitment.description}</Typography>
        <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1} className="recruitment-tags">
          <Chip size="small" icon={<AccessTimeRoundedIcon />} label={formatSchedule(recruitment.scheduledAt)} />
          <Chip size="small" icon={<HeadsetMicRoundedIcon />} label={recruitment.voiceChat ? 'VCあり' : 'VCなし'} />
          <Chip size="small" label={recruitment.playStyle} />
        </Stack>
        <Box className="participant-line">
          <Stack direction="row" alignItems="center" spacing={0.75}>
            <Avatar className="mini-avatar">{recruitment.displayName?.slice(0, 1) || 'G'}</Avatar>
            <Typography variant="caption" color="text.secondary">{recruitment.displayName || 'ゲーマー'} が募集</Typography>
          </Stack>
          <Typography variant="caption" fontWeight={700}>{count} / {recruitment.maxParticipants}人</Typography>
        </Box>
        <LinearProgress className="participant-progress" variant="determinate" value={Math.min(100, (count / recruitment.maxParticipants) * 100)} />
        <Box className="recruitment-footer">
          <Box className="participant-avatars">
            {Array.from({ length: Math.min(count, 5) }, (_, index) => <Avatar key={index} className={`mini-avatar participant-${index}`}>{index === 0 ? (recruitment.displayName?.slice(0, 1) || 'G') : 'G'}</Avatar>)}
            {count < recruitment.maxParticipants && <Avatar className="mini-avatar empty-avatar">+</Avatar>}
          </Box>
          {owner ? (
            <Stack direction="row" spacing={0.5}>
              {recruitment.status === 'open' && <Button size="small" onClick={onClose}>募集を終了</Button>}
              <IconButton aria-label="募集を削除" size="small" onClick={onDelete}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton>
            </Stack>
          ) : joined ? (
            <Button size="small" variant="outlined" startIcon={<PersonRemoveAlt1RoundedIcon />} onClick={onLeave}>参加取消</Button>
          ) : (
            <Button size="small" className={open ? 'primary-button compact-button' : 'join-button'} startIcon={open ? <PersonAddAltRoundedIcon /> : <CheckCircleRoundedIcon />} disabled={!open} onClick={onJoin}>
              {open ? '参加する' : full ? '定員に達しました' : '募集終了'}
            </Button>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
