# Protecting `main` and setting up `fwriend-bot`

These are Arthur's manual steps from ADR 0009. Run them in order.

## 1. Apply the `main` ruleset

```sh
gh api -X POST repos/ArthurBELLOC/FWriend/rulesets --input .github/rulesets/main.json
```

To change the ruleset, edit `main.json` in a reviewed pull request, then push it to GitHub:

```sh
id=$(gh api repos/ArthurBELLOC/FWriend/rulesets --jq '.[] | select(.name == "main") | .id')
gh api -X PUT "repos/ArthurBELLOC/FWriend/rulesets/$id" --input .github/rulesets/main.json
```

Two behaviors are unverified until this check passes: that merging a pull request counts as an update to `main`, and that the admin's pull-request bypass lets that merge through the `update` rule.

- `git push origin HEAD:main` with a local commit is rejected.
- A pull request you open yourself can be squash-merged without an approval.
- The merge button offers only squash.

If the squash merge is refused, remove `{ "type": "update" }` from `main.json` and run the `PUT` again. Agents can then merge an approved pull request, so update the first row of the `AGENTS.md` table.

## 2. Create the GitHub App

In GitHub, open Settings, then Developer settings, then GitHub Apps, then New GitHub App.

- Name: `fwriend-bot`. If the name is taken, pick another and update ADR 0009.
- Homepage URL: the repository URL.
- Webhook: inactive.
- Repository permissions: Contents read and write, Pull requests read and write, Issues read and write, Metadata read. Leave Workflows at no access, so the bot cannot push changes to `.github/workflows/`.
- Where can this app be installed: only on this account.

Install the app on `FWriend` only. Note the App ID and the installation ID from the installation URL.

## 3. Store the private key

Generate a private key on the app page, store it in the keychain, then delete the file:

```sh
secret-tool store --label='fwriend-bot private key' service fwriend-bot key private-key < fwriend-bot.private-key.pem
shred -u fwriend-bot.private-key.pem
```

## 4. Mint tokens

Pending. A script in `tools/` reads the key from the keychain, signs a JWT and prints a one-hour installation token for `GH_TOKEN`.

## 5. Set the commit identity

```sh
gh api '/users/fwriend-bot[bot]' --jq .id
```

Agents commit as `fwriend-bot[bot]` with the email `<id>+fwriend-bot[bot]@users.noreply.github.com`.
