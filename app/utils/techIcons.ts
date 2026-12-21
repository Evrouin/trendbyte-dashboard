const DEVICON_BASE = 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons'

const slugMap: Record<string, string> = {
  AWS: 'amazonwebservices/amazonwebservices-original',
  Delphi: 'delphi/delphi-original',
  MATLAB: 'matlab/matlab-original',
  Nix: 'nixos/nixos-original',
  Playwright: 'playwright/playwright-original',
  PowerShell: 'powershell/powershell-original',
  Angular: 'angularjs/angularjs-original',
  Azure: 'azure/azure-original',
  Blender: 'blender/blender-original',
  Bun: 'bun/bun-original',
  C: 'c/c-original',
  'C++': 'cplusplus/cplusplus-original',
  'C#': 'csharp/csharp-original',
  CSS: 'css3/css3-original',
  Clojure: 'clojure/clojure-original',
  Cloudflare: 'cloudflare/cloudflare-original',
  Dart: 'dart/dart-original',
  Debian: 'debian/debian-original',
  Deno: 'denojs/denojs-original',
  Django: 'django/django-plain',
  Docker: 'docker/docker-original',
  Electron: 'electron/electron-original',
  Elixir: 'elixir/elixir-original',
  Emacs: 'emacs/emacs-original',
  Express: 'express/express-original',
  Fedora: 'fedora/fedora-original',
  Figma: 'figma/figma-original',
  Flutter: 'flutter/flutter-original',
  GCP: 'googlecloud/googlecloud-original',
  Git: 'git/git-original',
  GitHub: 'github/github-original',
  GitLab: 'gitlab/gitlab-original',
  Go: 'go/go-original',
  Godot: 'godot/godot-original',
  Haskell: 'haskell/haskell-original',
  HTML: 'html5/html5-original',
  Java: 'java/java-original',
  JavaScript: 'javascript/javascript-original',
  Kafka: 'apachekafka/apachekafka-original',
  Kotlin: 'kotlin/kotlin-original',
  Kubernetes: 'kubernetes/kubernetes-original',
  Linux: 'linux/linux-original',
  Lua: 'lua/lua-original',
  MongoDB: 'mongodb/mongodb-original',
  MySQL: 'mysql/mysql-original',
  Netlify: 'netlify/netlify-original',
  'Next.js': 'nextjs/nextjs-original',
  Nginx: 'nginx/nginx-original',
  'Node.js': 'nodejs/nodejs-original',
  Notion: 'notion/notion-original',
  npm: 'npm/npm-original-wordmark',
  OAuth: 'oauth/oauth-original',
  PHP: 'php/php-original',
  Phoenix: 'phoenix/phoenix-original',
  PostgreSQL: 'postgresql/postgresql-original',
  Python: 'python/python-original',
  PyTorch: 'pytorch/pytorch-original',
  R: 'r/r-original',
  React: 'react/react-original',
  'React Native': 'react/react-original',
  Redis: 'redis/redis-original',
  Ruby: 'ruby/ruby-original',
  Rust: 'rust/rust-original',
  Scala: 'scala/scala-original',
  Spring: 'spring/spring-original',
  SQLite: 'sqlite/sqlite-original',
  Supabase: 'supabase/supabase-original',
  Swift: 'swift/swift-original',
  Tailwind: 'tailwindcss/tailwindcss-original',
  TypeScript: 'typescript/typescript-original',
  Ubuntu: 'ubuntu/ubuntu-original',
  Unity: 'unity/unity-original',
  Unreal: 'unrealengine/unrealengine-original',
  Vercel: 'vercel/vercel-original',
  Vim: 'vim/vim-original',
  Vite: 'vitejs/vitejs-original',
  'VS Code': 'vscode/vscode-original',
  WebAssembly: 'wasm/wasm-original',
  Windows: 'windows11/windows11-original',
  Zig: 'zig/zig-original',
}

export interface TechIconSource {
  url: string
  /** Single-colour artwork. It is inverted on the dark theme so it stays visible. */
  mono?: boolean
}

const LOBE_BASE = 'https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1/icons'
const SIMPLE_BASE = 'https://cdn.jsdelivr.net/npm/simple-icons@16/icons'

/**
 * Backup artwork for AI products and other names Devicon does not have. LobeHub icons cover
 * the AI brands. A `-color` slug is full colour, a plain slug is single colour.
 */
const lobeMap: Record<string, string> = {
  Anthropic: 'anthropic',
  ChatGPT: 'openai',
  Claude: 'claude-color',
  Cohere: 'cohere-color',
  Copilot: 'githubcopilot',
  Cursor: 'cursor',
  DeepSeek: 'deepseek-color',
  Gemini: 'gemini-color',
  Grok: 'grok',
  Groq: 'groq',
  'Hugging Face': 'huggingface-color',
  Kimi: 'kimi-color',
  LangChain: 'langchain-color',
  Llama: 'meta-color',
  Midjourney: 'midjourney',
  Mistral: 'mistral-color',
  Ollama: 'ollama',
  OpenAI: 'openai',
  Perplexity: 'perplexity-color',
  Qwen: 'qwen-color',
  'Stable Diffusion': 'stability-color',
  Windsurf: 'windsurf',
}

/**
 * Devicon logos drawn in black. They are inverted on the dark theme, or they would disappear
 * against the dark background.
 */
const darkDevicon = new Set([
  'Deno',
  'Emacs',
  'Express',
  'GitHub',
  'Kafka',
  'Next.js',
  'Rust',
  'Unreal',
  'Vercel',
])

/** Names whose Simple Icons slug is not the lower-cased name. */
const simpleMap: Record<string, string> = {
  '.NET': 'dotnet',
  'ASP.NET': 'dotnet',
  iOS: 'ios',
  macOS: 'macos',
  NVIDIA: 'nvidia',
  SwiftUI: 'swift',
  'Hugging Face': 'huggingface',
}

/** Simple Icons slug rules: `C++` is `cplusplus`, `C#` is `csharp`, and `.js` is `dotjs`. */
export const simpleIconSlug = (name: string): string =>
  simpleMap[name] ??
  name
    .toLowerCase()
    .replace(/\+/g, 'plus')
    .replace(/#/g, 'sharp')
    .replace(/\./g, 'dot')
    .replace(/[^a-z0-9]/g, '')

// Sources that failed to load once are skipped for the rest of the session, so a list of
// rows does not re-request the same missing icon over and over.
const failed = new Set<string>()
export const markIconFailed = (url: string) => failed.add(url)

/**
 * Icon candidates in the order they should be tried: Devicon (colour), then LobeHub for AI
 * brands, then Simple Icons (single colour) for anything else. An empty list means the caller
 * should show the generic glyph.
 */
export function getTechIconSources(name: string): TechIconSource[] {
  const sources: TechIconSource[] = []

  const devicon = slugMap[name]
  if (devicon)
    sources.push({
      url: `${DEVICON_BASE}/${devicon}.svg`,
      ...(darkDevicon.has(name) ? { mono: true } : {}),
    })

  const lobe = lobeMap[name]
  if (lobe) sources.push({ url: `${LOBE_BASE}/${lobe}.svg`, mono: !lobe.endsWith('-color') })

  const slug = simpleIconSlug(name)
  if (slug) sources.push({ url: `${SIMPLE_BASE}/${slug}.svg`, mono: true })

  return sources.filter((s) => !failed.has(s.url))
}

/** First candidate URL, or null when there is none. */
export function getTechIconUrl(name: string): string | null {
  return getTechIconSources(name)[0]?.url ?? null
}
