// Which social sign-in buttons to show. Pure, so a test can check the App Store rule without a phone.
//
// App Store guideline 4.8: an app that offers a third-party sign-in such as Google must also offer Sign in with Apple.
// So on iOS Google is shown only when Apple is shown too. Apple's own sign-in does not exist on Android.
export function visibleProviders(input: { platform: string; appleOk: boolean; googleReady: boolean; enabled: boolean }): { apple: boolean; google: boolean } {
  if (!input.enabled) return { apple: false, google: false };
  const apple = input.platform === 'ios' && input.appleOk;
  const google = input.googleReady && (input.platform !== 'ios' || apple);
  return { apple, google };
}
