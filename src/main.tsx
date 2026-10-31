import { createRoot } from 'react-dom/client';
import { Amplify } from 'aws-amplify';
import { awsConfig } from './amplifyconfig';
import App from './App.tsx';
import './index.css';

// Configure AWS Amplify with Cognito settings
Amplify.configure(awsConfig);

createRoot(document.getElementById('root')!).render(<App />);
