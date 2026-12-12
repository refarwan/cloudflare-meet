import path from "node:path";

import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import checkFile from "eslint-plugin-check-file";
import svelte from "eslint-plugin-svelte";
import { defineConfig, includeIgnoreFile } from "eslint/config";
import globals from "globals";
import ts from "typescript-eslint";

const gitignorePath = path.resolve(import.meta.dirname, ".gitignore");

export default defineConfig(
  includeIgnoreFile(gitignorePath),
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  prettier,
  svelte.configs.prettier,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      "no-undef": "off"
    }
  },
  {
    files: ["**/*.svelte", "**/*.svelte.ts", "**/*.svelte.js"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        extraFileExtensions: [".svelte"],
        parser: ts.parser
      }
    }
  },
  {
    rules: {}
  },
  {
    files: ["src/**/*.{js,ts,svelte}"],
    ignores: ["src/**/i18n/**"],
    plugins: {
      "check-file": checkFile
    },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        {
          "src/**/!(\\+*).svelte": "PASCAL_CASE",
          "src/**/!(\\+*).{ts,js}": "KEBAB_CASE",
          "src/**/\\+*.svelte": "[+](page|layout|error)*(@*([a-zA-Z0-9_-]))",
          "src/**/\\+*.{ts,js}": "[+](page|layout|server)*(@*([a-zA-Z0-9_-]))"
        },
        {
          ignoreMiddleExtensions: true
        }
      ],
      "check-file/folder-naming-convention": [
        "error",
        {
          "src/**/":
            "@(+([a-z0-9])*(-+([a-z0-9]))|\\(+([a-z0-9])*(-+([a-z0-9]))\\)|\\[*([a-zA-Z0-9_.=-])\\]|\\[\\[*([a-zA-Z0-9_.=-])\\]\\])"
        }
      ]
    }
  },
  {
    files: ["src/**/i18n/**/*.{ts,js}"],
    plugins: {
      "check-file": checkFile
    },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        {
          "**/*.{ts,js}": "+([a-z])*([a-z0-9])*(-+([a-zA-Z0-9]))"
        },
        {
          ignoreMiddleExtensions: true
        }
      ]
    }
  }
);
