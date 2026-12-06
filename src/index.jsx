import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { createTheme, CssBaseline, ThemeProvider } from '@mui/material';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#9870f3' },
    secondary: { main: '#bb8aff' },
    background: { default: '#08090d', paper: '#101117' },
    text: { primary: '#f2f0f8', secondary: '#9697a5' }
  },
  typography: {
    fontFamily: "'DM Sans', 'Noto Sans JP', sans-serif"
  },
  shape: { borderRadius: 10 }
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
