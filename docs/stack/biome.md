# Biome

> A fast, unified linter and formatter for JavaScript and TypeScript.

## Overview

[Biome](https://biomejs.dev) replaces both ESLint and Prettier with a single, Rust-powered tool that's dramatically faster and requires less configuration.

## Why Biome?

### Philosophy: One Tool, Many Jobs

Biome combines linting, formatting, and organizing imports:

| Feature | ESLint + Prettier | Biome |
|---------|-------------------|-------|
| **Speed** | Baseline | 15-25x faster |
| **Configuration** | Multiple files | Single `biome.json` |
| **Install Size** | ~200MB | ~30MB |
| **Rules** | 400+ (ESLint alone) | 427+ |
| **Formatter** | Prettier (separate) | Built-in |
| **TypeScript** | Plugins required | Native support |

### Performance Benefits

- **CI Pipeline Speed**: Lint checks complete in seconds, not minutes
- **Developer Experience**: Instant feedback in IDE
- **Large Codebases**: Scales without performance degradation

## Implementation in Cartova

### Configuration

```json
// biome.json
{
  "$schema": "https://biomejs.dev/schemas/2.3.1/schema.json",
  "plugins": ["./biome-plugins/no-hono-http-exception.grit"],
  "overrides": [
    {
      "includes": ["src/routes/**"],
      "plugins": ["./biome-plugins/no-direct-hono-validator.grit"]
    }
  ],
  "vcs": {
    "enabled": true,
    "clientKind": "git",
    "useIgnoreFile": true
  },
  "files": {
    "ignoreUnknown": false
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 120
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "suspicious": {
        "noExplicitAny": "error"
      },
      "style": {
        "noNonNullAssertion": "off"
      }
    }
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "single"
    }
  },
  "assist": {
    "enabled": true,
    "actions": {
      "source": {
        "organizeImports": "on"
      }
    }
  }
}
```

### Key Configuration Choices

| Setting | Value | Rationale |
|---------|-------|-----------|
| **indentStyle** | `space` | Consistent rendering across environments |
| **indentWidth** | `2` | Standard TypeScript convention |
| **lineWidth** | `120` | Balance readability and modern screens |
| **quoteStyle** | `single` | Cleaner, less shift-key pressing |
| **noExplicitAny** | `error` | Enforce type safety |
| **organizeImports** | `on` | Automatic import organization |

### Custom Plugins

Biome supports custom lint rules via Grit patterns:

```javascript
// biome-plugins/no-hono-http-exception.grit
// Prevents using Hono's built-in HTTPException
// Enforces @httpx/exception for HTTP errors

`throw new HTTPException($_, $_)` => {
  error("Use @httpx/exception instead of Hono's HTTPException")
}
```

```javascript
// biome-plugins/no-direct-hono-validator.grit
// Ensures validation goes through our standardValidator pattern

`validator($type, $_)` where {
  $type <: not `"json"`,
  $type <: not `"param"`,
  $type <: not `"query"`,
} => {
  error("Use standardValidator from @hono/standard-validator")
}
```

### NPM Scripts

```json
// package.json
{
  "scripts": {
    "format": "biome format --write",
    "lint": "biome lint",
    "lint:fix": "biome lint --write"
  }
}
```

## IDE Integration

### VS Code

Install the [Biome VS Code extension](https://marketplace.visualstudio.com/items?itemName=biomejs.biome):

```json
// .vscode/settings.json
{
  "editor.defaultFormatter": "biomejs.biome",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.organizeImports.biome": "explicit"
  }
}
```

### Features in IDE

- **Real-time linting**: Errors appear as you type
- **Quick fixes**: One-click auto-fixes for issues
- **Format on save**: Automatic formatting
- **Import organization**: Auto-sort and group imports

## Rule Categories

### Recommended Rules

Biome's recommended ruleset includes:

```
suspicious/   # Likely bugs and mistakes
  - noExplicitAny      → We escalate to "error"
  - noDoubleEquals     → Use === instead of ==
  - noAsyncPromiseExecutor
  
style/        # Code style consistency  
  - useConst           → Prefer const over let
  - noNonNullAssertion → We disable for flexibility
  - useTemplate        → Prefer template literals
  
complexity/   # Reduce cognitive load
  - noForEach          → Prefer for...of loops
  - useFlatMap         → Prefer flatMap over map().flat()
  
correctness/  # Avoid runtime errors
  - noUnusedVariables
  - noUnreachable
```

### Custom Rules for Cartova

```json
{
  "linter": {
    "rules": {
      "suspicious": {
        "noExplicitAny": "error"  // Strict type safety
      },
      "style": {
        "noNonNullAssertion": "off"  // Allow c.user! patterns
      }
    }
  }
}
```

**Why `noNonNullAssertion: off`?**

Our middleware guarantees context properties:

```typescript
// After requiresSignedInUser middleware, c.user is guaranteed non-null
router.use(requiresSignedInUser);

router.get('/me', async (c) => {
  return c.json({ user: c.user! });  // Safe, middleware ensures this
});
```

## Commands

### Format Code

```bash
# Check formatting (no changes)
pnpm biome format --check

# Fix formatting
pnpm format  # or: pnpm biome format --write
```

### Lint Code

```bash
# Check for lint errors
pnpm lint  # or: pnpm biome lint

# Auto-fix lint errors
pnpm lint:fix  # or: pnpm biome lint --write
```

### Check Everything

```bash
# Format + lint in one command
pnpm biome check

# With auto-fix
pnpm biome check --write
```

## Migration from ESLint/Prettier

If migrating an existing project:

```bash
# Migrate ESLint config
npx biome migrate eslint

# Migrate Prettier config
npx biome migrate prettier
```

## Best Practices

### 1. Run in CI

```yaml
# .github/workflows/lint.yml
- name: Check formatting
  run: pnpm biome format --check

- name: Run linter
  run: pnpm biome lint
```

### 2. Use Editor Integration

- Install VS Code extension
- Enable format on save
- Enable organize imports on save

### 3. Commit Clean Code

```bash
# Pre-commit hook (with lint-staged)
{
  "*.{js,ts,tsx}": ["biome check --write"]
}
```

### 4. Override Per-Directory

```json
{
  "overrides": [
    {
      "includes": ["src/routes/**"],
      "plugins": ["./custom-route-rules.grit"]
    },
    {
      "includes": ["tests/**"],
      "linter": {
        "rules": {
          "suspicious": {
            "noExplicitAny": "off"  // Allow any in tests
          }
        }
      }
    }
  ]
}
```

## Comparison: Before and After

### Before (ESLint + Prettier)

```
package.json:
  "devDependencies": {
    "eslint": "^8.x",
    "@typescript-eslint/parser": "^6.x",
    "@typescript-eslint/eslint-plugin": "^6.x",
    "eslint-config-prettier": "^9.x",
    "eslint-plugin-import": "^2.x",
    "prettier": "^3.x"
  }

Files:
  .eslintrc.js
  .prettierrc
  .prettierignore

Time to lint: ~15s
```

### After (Biome)

```
package.json:
  "devDependencies": {
    "@biomejs/biome": "^2.x"
  }

Files:
  biome.json

Time to lint: <1s (15x faster)
```

## Resources

- [Biome Documentation](https://biomejs.dev)
- [Rule Reference](https://biomejs.dev/linter/rules/)
- [VS Code Extension](https://marketplace.visualstudio.com/items?itemName=biomejs.biome)
- [Migration Guide](https://biomejs.dev/guides/migrate-from-eslint-and-prettier/)

---

*Next: [Vitest](./vitest.md) — Modern testing framework*
