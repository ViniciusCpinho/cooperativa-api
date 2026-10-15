import { realpathSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

const pdfkitRoot = path.relative(
  process.cwd(),
  realpathSync(path.join(process.cwd(), "node_modules/pdfkit")),
);
const pdfkitFonts = [`./${pdfkitRoot}/js/standard-fonts/**/*`];

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfkit", "pg", "@prisma/client", "@prisma/adapter-pg"],
  outputFileTracingIncludes: {
    "/ciclos/[id]/produtores/[produtorId]/lista/pdf": pdfkitFonts,
    "/recibos/[id]/pdf": pdfkitFonts,
    "/relatorios/entregas/pdf": pdfkitFonts,
  },
};

export default nextConfig;
