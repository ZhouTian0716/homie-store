/** Cognito error name → translation key. Anything else shows a general message. */
const keys = {
  NotAuthorizedException: "account.errors.wrongPassword",
  UserNotFoundException: "account.errors.wrongPassword",
  UsernameExistsException: "account.errors.emailTaken",
  CodeMismatchException: "account.errors.wrongCode",
  EnableSoftwareTokenMFAException: "account.errors.wrongCode",
  ExpiredCodeException: "account.errors.expiredCode",
  LimitExceededException: "account.errors.tooMany",
  TooManyRequestsException: "account.errors.tooMany",
  TooManyFailedAttemptsException: "account.errors.tooMany",
} as const;

export function errorKey(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  return name in keys ? keys[name as keyof typeof keys] : "account.errors.general";
}
