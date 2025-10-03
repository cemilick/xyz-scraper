#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

function writeFileIfNotExists(filePath, templatePath) {
  if (!fs.existsSync(filePath)) {
    const content = fs.readFileSync(templatePath, "utf-8");
    fs.writeFileSync(filePath, content, "utf-8");
    console.log(`✅ Created ${filePath}`);
  } else {
    console.log(`⚠️  Skipped (already exists): ${filePath}`);
  }
}

function initProject() {
  const basePath = process.cwd();
  const templatesPath = path.join(__dirname, "../init");

  // Struktur folder
  const dirs = ["src", "src/config"];
  dirs.forEach((dir) => {
    const dirPath = path.join(basePath, dir);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      console.log(`📂 Created folder: ${dir}`);
    }
  });

  // File templates
  const files = [
    { target: "src/controller.js", template: "controller.js" },
    { target: "src/model.js", template: "model.js" },
    { target: "src/regenerator.js", template: "regenerator.js" },
    { target: "src/config/config.js", template: "config.js" },
    { target: ".env", template: ".env.example" },
    { target: "index.js", template: "main.js" }
  ];

  files.forEach(({ target, template }) => {
    writeFileIfNotExists(
      path.join(basePath, target),
      path.join(templatesPath, template)
    );
  });

  console.log("\n🎉 Project initialized successfully!");
}

const args = process.argv.slice(2);
if (args[0] === "init") {
  initProject();
} else {
  console.log("Usage: xyz-scraper init");
}
