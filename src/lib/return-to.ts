const storyPathPattern = /^\/blogs\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function getSafeReturnPath(value: string | undefined) {
  return value && storyPathPattern.test(value) ? value : "/dashboard";
}
