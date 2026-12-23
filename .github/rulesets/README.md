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

After each change, check that the ruleset still holds:

- `git push origin HEAD:main` with a local commit is rejected.
- A pull request you open yourself can be squash-merged without an approval, with `gh pr merge <n> --squash --admin` or the bypass checkbox in the web UI.
- The merge button offers only squash.

## 2. Create the GitHub App

In GitHub, open Settings, then Developer settings, then GitHub Apps, then New GitHub App.

- Name: `fwriend-bot`. If the name is taken, pick another and update ADR 0009.
- Homepage URL: the repository URL.
- Webhook: inactive.
- Repository permissions: Contents read and write, Pull requests read and write, Issues read and write, Metadata read. Leave Workflows at no access, so the bot cannot push changes to `.github/workflows/`.
- Where can this app be installed: only on this account.

Install the app on `FWriend` only. Note the App ID and the installation ID from the installation URL.

## 3. Store the private key

`secret-tool` needs a Secret Service provider. On Hyprland, install `gnome-keyring`. D-Bus starts it on first use, and the first store asks for a password for the new keyring.

Generate a private key on the app page, store it in the keychain, then delete the file. GitHub names the file `fwriend-bot.<date>.private-key.pem`:

```sh
secret-tool store --label='fwriend-bot private key' service fwriend-bot key private-key < ~/Downloads/fwriend-bot.<date>.private-key.pem
secret-tool search --all service fwriend-bot | grep '^label'
shred -u ~/Downloads/fwriend-bot.<date>.private-key.pem
```

## 4. Mint tokens

`tools/fwriend-bot-token` reads the key from the keychain, signs a JWT and prints a one-hour installation token. Pass it to `gh` without printing it:

```sh
GH_TOKEN=$(tools/fwriend-bot-token) gh api /installation/repositories --jq '.repositories[].full_name'
```

This prints `ArthurBELLOC/FWriend` and nothing else.

## 5. Set the commit identity

Agents commit as `fwriend-bot[bot]` with the email `372840431+fwriend-bot[bot]@users.noreply.github.com`. The id comes from `gh api '/users/fwriend-bot[bot]' --jq .id`.
