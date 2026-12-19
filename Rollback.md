# Rollback & Recovery Procedures

## 1. General Principles
- Any modification that causes build failures, breaking contract changes between client/server, or deployment regressions must follow a safe rollback procedure.
- Destructive commands (e.g. `git reset --hard`, database collection drops) are strictly prohibited without prior authorization.

## 2. Configuration & Dependency Rollback
- If a dependency installation fails or causes version conflicts:
  1. Remove affected package from `package.json`.
  2. Restore clean lockfile: `git checkout package-lock.json`.
  3. Re-run `npm clean-install`.

## 3. Database & Rules Rollback
- Firestore rules changes:
  1. If rules allow unintended access, immediately revert `firestore.rules` to:
     ```
     rules_version = '2';
     service cloud.firestore {
       match /databases/{database}/documents {
         match /{document=**} {
           allow read, write: if false;
         }
       }
     }
     ```
  2. Re-deploy rules using Firebase CLI.

## 4. Environment & Secrets Rollback
- If invalid credentials prevent application startup, verify against `.env.example` to ensure required keys are present and correctly typed.
