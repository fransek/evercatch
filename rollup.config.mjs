import typescript from "@rollup/plugin-typescript";

/**
 * The package.json sets `"type": "module"`, so Node would parse the CommonJS
 * output as ESM. Emitting a nested package.json marks the CJS build directory
 * as CommonJS.
 * @returns {import('rollup').Plugin}
 */
const commonjsPackageJson = () => ({
  name: "commonjs-package-json",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "package.json",
      source: JSON.stringify({ type: "commonjs" }, null, 2) + "\n",
    });
  },
});

// Source imports are extensionless (`./lib/utils`), and TypeScript copies them
// verbatim into the emitted declarations. Node16/NodeNext consumers can't
// resolve those from an ESM-flavoured `.d.ts`, so every re-export silently
// turns into `any`. Rewriting the specifiers here keeps the source clean while
// still shipping declarations that resolve under every moduleResolution mode.
/** @returns {import('rollup').Plugin} */
const addDeclarationExtensions = () => ({
  name: "add-declaration-extensions",
  generateBundle(_options, bundle) {
    const declarations = new Set(
      Object.keys(bundle).filter((f) => f.endsWith(".d.ts")),
    );
    const resolve = (fromFile, spec) => {
      const base = new URL(spec, `file:///${fromFile}`).pathname.slice(1);
      if (declarations.has(`${base}.d.ts`)) return `${spec}.js`;
      if (declarations.has(`${base}/index.d.ts`)) return `${spec}/index.js`;
      return null;
    };
    for (const fileName of declarations) {
      const file = bundle[fileName];
      file.source = file.source.replace(
        /((?:from|import)\s+)"(\.[^"]*)"/g,
        (match, prefix, spec) => {
          if (/\.(js|css|json)$/.test(spec)) return match;
          const rewritten = resolve(fileName, spec);
          if (!rewritten) {
            this.warn(`Could not resolve "${spec}" in ${fileName}`);
            return match;
          }
          return `${prefix}"${rewritten}"`;
        },
      );
    }
  },
});

/** @type {() => import('rollup').RollupOptions} */
const createConfig = (format, dir) => ({
  input: "src/index.ts",
  output: {
    dir,
    format,
    sourcemap: true,
    preserveModules: true,
  },
  plugins: [
    typescript({
      compilerOptions: {
        declarationDir: dir,
        emitDeclarationOnly: true,
      },
      exclude: ["**/*.test.ts", "**/*.spec.ts"],
    }),
    ...(format === "cjs" ? [commonjsPackageJson()] : []),
    // Must come after the typescript plugin, which emits the declarations.
    addDeclarationExtensions(),
  ],
});

export default [
  createConfig("cjs", "dist/cjs"),
  createConfig("esm", "dist/esm"),
];
