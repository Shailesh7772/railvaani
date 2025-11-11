# Railvaani GitHub Repository

This directory contains GitHub-specific configuration files for the Railvaani project.

## 📁 Contents

- **ISSUE_TEMPLATE/**: Templates for bug reports and feature requests
- **PULL_REQUEST_TEMPLATE.md**: Template for pull requests
- **workflows/**: GitHub Actions CI/CD workflows

## 🔧 Setup Instructions

### Initial Repository Setup

1. **Create a new repository on GitHub**
   - Go to https://github.com/new
   - Repository name: `railvaani`
   - Description: "A Real-Time Natural Language Translation Engine for Multilingual Railway Announcements"
   - Visibility: Public (or Private)
   - Initialize with README: No (we already have one)

2. **Initialize Git in your local project**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Railvaani - Multilingual Railway Announcement System"
   ```

3. **Connect to GitHub**
   ```bash
   git remote add origin https://github.com/yourusername/railvaani.git
   git branch -M main
   git push -u origin main
   ```

### Repository Settings

1. **Update Repository URL in package.json**
   - Replace `yourusername` with your GitHub username
   - File: `package.json` → `repository.url`

2. **Configure GitHub Pages** (if needed)
   - Settings → Pages
   - Source: Deploy from a branch
   - Branch: `gh-pages`

3. **Enable GitHub Actions**
   - Settings → Actions → General
   - Allow all actions and reusable workflows

4. **Add Topics/Tags**
   - Go to repository main page
   - Click on gear icon next to "About"
   - Add topics: `railway`, `multilingual`, `translation`, `text-to-speech`, `nextjs`, `fastapi`, `real-time`, `indian-railways`

5. **Add Repository Description**
   ```
   🚄 A Real-Time Natural Language Translation Engine for Multilingual Railway Announcements | Supports 25+ languages including Indian regional languages
   ```

### Badges (Optional)

Add to README.md if desired:
```markdown
![GitHub stars](https://img.shields.io/github/stars/yourusername/railvaani?style=social)
![GitHub forks](https://img.shields.io/github/forks/yourusername/railvaani?style=social)
![GitHub issues](https://img.shields.io/github/issues/yourusername/railvaani)
![GitHub license](https://img.shields.io/github/license/yourusername/railvaani)
```

## 📋 Next Steps

1. ✅ Create repository on GitHub
2. ✅ Push code to GitHub
3. ✅ Update repository URL in package.json
4. ✅ Add repository description and topics
5. ✅ Enable GitHub Actions
6. ✅ Create first release (v1.0.0)
7. ✅ Add collaborators (if needed)

## 🚀 Creating Your First Release

1. Go to **Releases** → **Create a new release**
2. Tag: `v1.0.0`
3. Title: `Railvaani v1.0.0 - Initial Release`
4. Description: Copy from CHANGELOG or README
5. Publish release

## 📝 License

The project uses MIT License. Make sure LICENSE file is properly included.

