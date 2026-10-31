import { ResourcesConfig } from 'aws-amplify';

export const awsConfig: ResourcesConfig = {
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_AWS_USER_POOL_ID || 'us-east-1_gYBNrYzyA',
      userPoolClientId: import.meta.env.VITE_AWS_USER_POOL_CLIENT_ID || '3e2vflb2747c7b1d70q719p8se',
      signUpVerificationMethod: 'code',
      loginWith: {
        email: true,
      }
    }
  }
};
