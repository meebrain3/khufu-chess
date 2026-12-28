export const statusCodes = { SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED', PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE' };
export const GoogleSignin = {
  configure() {},
  async hasPlayServices() {
    return true;
  },
  async signIn(): Promise<any> {
    throw new Error('Google sign-in runs in the Android app');
  },
  async signOut() {},
};
