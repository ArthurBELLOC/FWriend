# Protecting `main` and setting up `fwriend-bot`

These are Arthur's manual steps from ADR 0009. Run them in order.

## 1. Apply the `main` and `main-checks` rulesets

```sh
gh api -X POST repos/ArthurBELLOC/FWriend/rulesets --input .github/rulesets/main.json
gh api -X POST repos/ArthurBELLOC/FWriend/rulesets --input .github/rulesets/main-checks.json
```

`main` holds the review rules, and you can bypass it to merge your own pull requests. `main-checks` holds the required status checks and has no bypass actor, so `--admin` cannot merge a red pull request. The checks are pinned to the GitHub Actions app, id 15368, so no other app can report them.

To change a ruleset, edit its file in a reviewed pull request, then push it to GitHub:

```sh
name=main-checks
id=$(gh api repos/ArthurBELLOC/FWriend/rulesets --jq ".[] | select(.name == \"$name\") | .id")
gh api -X PUT "repos/ArthurBELLOC/FWriend/rulesets/$id" --input ".github/rulesets/$name.json"
```

Add a job to `main-checks` only after the workflow that defines it is on `main`. A required check that never reports blocks every pull request.

If a pull request has to merge while a required check fails, for example a check that cannot pass until the pull request itself lands, set `enforcement` to `disabled` in `main-checks.json`, push the ruleset, merge, then set it back to `active` and push again.

After each change, check that the rulesets still hold:

- `git push origin HEAD:main` with a local commit is rejected.
- A pull request you open yourself can be squash-merged without an approval, with `gh pr merge <n> --squash --admin` or the bypass checkbox in the web UI.
- A pull request with a failing required check cannot be merged, even with `gh pr merge <n> --squash --admin`.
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
