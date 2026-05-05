import { Transform } from 'class-transformer';

// Usernames are stored in lowercase canonical form so logins, lookups, and
// uniqueness checks all match regardless of how the user types it.
export function NormalizeUsername() {
  return Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
}
