# Bannerify CLI

Command-line interface for [Bannerify](https://bannerify.co) — generate images, PDFs, and videos at scale, straight from your terminal. Built for developers, agents, and automation.

[![npm version](https://img.shields.io/npm/v/bannerify-cli.svg)](https://www.npmjs.com/package/bannerify-cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

## Install

It needs Node.js 20 or later.

```bash
npm install -g bannerify-cli
# or use on demand
npx bannerify-cli <command>
```

## Quick start

```bash
# 1. Save your API key (persisted, like git config)
bannerify config set apiKey ban_xxxxxxxxxxxx

# 2. Verify it works
bannerify whoami

# 3. Generate an image from a template
bannerify create image tpl_xxxxx -o out.png

# 4. Generate a PDF
bannerify create pdf tpl_xxxxx -o out.pdf
```

Running `bannerify` with no config in an interactive terminal launches a guided onboarding that validates your key and saves it for you.

## Configuration

The API key (and other settings) are stored persistently at `$XDG_CONFIG_HOME/bannerify/config.json` (or `~/.config/bannerify/config.json`). The file is created with `0600` permissions.

```bash
bannerify config set <key> [value]   # set a value (prompts if value omitted)
bannerify config get <key>           # print a value (apiKey masked; --show reveals)
bannerify config list                # list all values
bannerify config delete <key>        # remove a value
```

Config keys: `apiKey`, `baseUrl`, `defaultFormat`, `outputDir`.

### API key resolution

The CLI resolves your API key in this order:

1. `--api-key` flag
2. `BANNERIFY_API_KEY` environment variable
3. persisted config (`apiKey`)

This makes it easy to override per-command or per-environment without changing global config.

## Create images & PDFs

```bash
bannerify create image <templateId> [options]
bannerify create pdf   <templateId> [options]
```

Options:

| Option | Description |
| --- | --- |
| `-o, --out <path>` | Output file path. For stdout use `--out=-` or `-o=-` |
| `--format <png\|jpeg\|webp>` | Image format (image only; default: `png`) |
| `-m, --modifications '<json>'` | JSON array of modifications |
| `--modifications-file <path>` | Read modifications from a JSON file (use `-` for stdin) |
| `--quality <1-100>` | Encoder quality of `jpeg` and `webp` (images only) |
| `--api-key <key>` | Override the configured API key |
| `--base-url <url>` | Override the API base URL |
| `--json` | Output structured JSON (machine-readable) |
| `-q, --quiet` | Suppress non-essential output |

### Examples

```bash
# Image with text modification
bannerify create image tpl_xxx -o out.png \
  --modifications '[{"name":"title","text":"Hello world"}]'

# Pipe image bytes to another tool (agent-friendly)
bannerify create image tpl_xxx --out=- --quiet | base64 > out.b64

# PDF from stdin modifications
echo '[{"name":"title","text":"From stdin"}]' | bannerify create image tpl_xxx --modifications-file - -o out.png

# Use a specific format
bannerify create image tpl_xxx --format webp -o out.webp
```

## Store the file and get its URL

```bash
bannerify create stored-image <templateId> [--format jpeg --quality 80]
bannerify create stored-pdf   <templateId>
```

Both print the public URL of the file. To store it in your own S3-compatible bucket (Scale and Enterprise plans), pass `--s3-config` with a JSON file, or `-` for stdin. The keys are read from the file and are never arguments of the command:

```json
{
  "endPoint": "s3.amazonaws.com",
  "region": "us-east-1",
  "bucket": "my-bucket",
  "accessKey": "...",
  "secretKey": "..."
}
```

```bash
bannerify create stored-image tpl_xxx --s3-config ./s3.json
```

## Videos (beta)

```bash
bannerify video render <templateId>   # show the progress, then print the URL of the MP4
bannerify video create <templateId>   # start the render and print the id of the video
bannerify video wait <videoId>        # follow a started video, then print the URL
bannerify video get <videoId>         # print its status, and its URL once done
```

`render` and `create` take `--modifications` and `--modifications-file`. The progress goes to stderr, and `--quiet` hides it. Each second of a video counts as one generation, and as two at 60 fps.

`--webhook-url` sends a signed request to your URL when the video is ready or failed, and `--s3-config` saves the MP4 to your own bucket:

```bash
bannerify video create tpl_xxx --webhook-url https://example.com/hooks/bannerify --s3-config ./s3.json
```

## Templates

```bash
bannerify templates list [--include-layers] [--embed-user-id <id>]
bannerify templates get <templateId>
```

Each line is the id and the name of a template, separated by a tab. A layer line starts with a tab and has the name and the type of the layer.

## Signed URLs

```bash
bannerify url <templateId> [--format png|jpeg|webp|mp4|m3u8] [--quality <1-100>] [--nocache] [--frame <n>]
```

It prints a URL that renders the template when someone opens it, and sends no request. It takes `--modifications` too. `--frame` draws one frame of a video template as an image, and `mp4` or `m3u8` give the video itself.

## Built for agents & automation

The CLI is designed for programmatic, parallel, and scripted use:

- **Non-interactive by default in CI/pipes.** When stdin/stdout is not a TTY, it never prompts; missing auth fails fast with actionable guidance.
- **Structured JSON output.** Pass `--json` to get machine-readable results on stdout.
- **Stdout is data, stderr is messages.** Human text goes to stderr so piping image/PDF bytes to stdout stays clean.
- **Exit codes.** `0` success, `1` generic error, `2` auth error (401/403).
- **Environment override.** Set `BANNERIFY_API_KEY` to skip config entirely — ideal for CI and containers.

JSON success (create image):

```json
{"ok":true,"command":"create image","templateId":"tpl_xxx","format":"png","path":"out.png","bytes":80734}
```

JSON error:

```json
{"ok":false,"error":{"code":"NOT_FOUND","message":"template tpl_xxx not found","docs":"...","requestId":"req:..."}}
```

## Commands reference

| Command | Description |
| --- | --- |
| `bannerify config set/get/list/delete` | Manage persistent configuration |
| `bannerify whoami` | Verify your API key and show the linked project |
| `bannerify create image <templateId>` | Generate an image (png, jpeg, webp) |
| `bannerify create pdf <templateId>` | Generate a PDF |
| `bannerify create stored-image/stored-pdf <templateId>` | Store the file and print its URL |
| `bannerify video render/create/wait/get` | Render video templates (beta) |
| `bannerify templates list/get` | List templates and their layers |
| `bannerify url <templateId>` | Print a signed URL |
| `bannerify --version` / `-v` | Print the CLI version |
| `bannerify --help` / `-h` | Show help (works on every subcommand) |

## How it works

The CLI is built on the official [`bannerify-js`](https://www.npmjs.com/package/bannerify-js) SDK and packaged as a single bundled file for fast cold start — important when generating many images in parallel. It uses [citty](https://github.com/unjs/citty) for commands, [@clack/prompts](https://github.com/bombshell-dev/clack) for onboarding, and [ts-pattern](https://github.com/gvergnaud/ts-pattern) for result handling.

## Development

`src/generated` holds the descriptions and the flags of the commands, made from the OpenAPI spec of the API. In the Bannerify repository, run `bun run sdks:generate`; do not edit these files. A test fails when an operation of the API has no command.

```bash
bun install
bun run build       # tsup -> dist/index.js (single-file ESM bundle)
bun run typecheck   # tsc --noEmit
bun test ./test/*.unit.ts
```

## License

MIT
