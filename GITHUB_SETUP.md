# 🚀 GitHub Repository Setup Guide

This guide will help you set up the Railvaani project on GitHub.

## 📋 Prerequisites

- Git installed on your system
- GitHub account
- Terminal/Command Prompt access

## 🔧 Step-by-Step Setup

### Step 1: Create GitHub Repository

1. Go to [GitHub](https://github.com) and sign in
2. Click the **+** icon in the top right → **New repository**
3. Fill in the details:
   - **Repository name**: `railvaani`
   - **Description**: `🚄 A Real-Time Natural Language Translation Engine for Multilingual Railway Announcements`
   - **Visibility**: Choose Public or Private
   - **Initialize repository**: ❌ **DO NOT** check "Add a README" (we already have one)
   - Click **Create repository**

### Step 2: Update Repository URL

Before pushing, update the repository URL in `package.json`:

1. Open `package.json`
2. Find the `repository.url` field
3. Replace `yourusername` with your actual GitHub username:
   ```json
   "repository": {
     "type": "git",
     "url": "https://github.com/YOUR_USERNAME/railvaani.git"
   }
   ```

### Step 3: Initialize Git (if not already done)

```bash
# Navigate to project directory
cd C:\railway-announcements

# Initialize git (if not already initialized)
git init

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: Railvaani v1.0.0 - Multilingual Railway Announcement System"
```

### Step 4: Connect to GitHub

```bash
# Add remote repository (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/railvaani.git

# Rename branch to main (if needed)
git branch -M main

# Push to GitHub
git push -u origin main
```

### Step 5: Configure Repository Settings

1. **Go to your repository on GitHub**
2. **Click Settings** (top right)
3. **Configure the following:**

   #### General Settings
   - Update description if needed
   - Add topics: `railway`, `multilingual`, `translation`, `text-to-speech`, `nextjs`, `fastapi`, `real-time`, `indian-railways`

   #### Actions Settings
   - Go to **Actions** → **General**
   - Enable "Allow all actions and reusable workflows"
   - Save changes

   #### Pages (Optional)
   - Go to **Pages**
   - Source: Deploy from a branch
   - Branch: `gh-pages` (if you want GitHub Pages)

### Step 6: Create First Release

1. Go to **Releases** (right sidebar)
2. Click **Create a new release**
3. Fill in:
   - **Tag version**: `v1.0.0`
   - **Release title**: `Railvaani v1.0.0 - Initial Release`
   - **Description**: Copy from `CHANGELOG.md`
4. Click **Publish release**

## 📝 Repository Structure

Your repository should now have:

```
railvaani/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   ├── workflows/
│   │   └── ci.yml
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── README.md
├── app/
├── components/
├── hooks/
├── lib/
├── python-services/
├── public/
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── package.json
├── README.md
└── ... (other project files)
```

## ✅ Verification Checklist

- [ ] Repository created on GitHub
- [ ] Code pushed to GitHub
- [ ] Repository URL updated in package.json
- [ ] Repository description and topics added
- [ ] GitHub Actions enabled
- [ ] First release created
- [ ] README displays correctly
- [ ] All files are committed and pushed

## 🎨 Optional Enhancements

### Add Repository Badges

Add these to the top of your README.md (after the title):

```markdown
![GitHub stars](https://img.shields.io/github/stars/YOUR_USERNAME/railvaani?style=social)
![GitHub forks](https://img.shields.io/github/forks/YOUR_USERNAME/railvaani?style=social)
![GitHub issues](https://img.shields.io/github/issues/YOUR_USERNAME/railvaani)
![GitHub license](https://img.shields.io/github/license/YOUR_USERNAME/railvaani)
```

### Add Social Preview

1. Create a social preview image (1200x630px)
2. Save as `.github/social-preview.png`
3. GitHub will automatically use it

## 🚨 Troubleshooting

### Authentication Issues

If you get authentication errors:

```bash
# Use GitHub CLI
gh auth login

# Or use Personal Access Token
git remote set-url origin https://YOUR_TOKEN@github.com/YOUR_USERNAME/railvaani.git
```

### Large File Issues

If you have large files:

```bash
# Install Git LFS
git lfs install
git lfs track "*.png"
git lfs track "*.jpg"
git add .gitattributes
```

### Push Rejected

If push is rejected:

```bash
# Pull first
git pull origin main --allow-unrelated-histories

# Then push
git push -u origin main
```

## 📞 Need Help?

- Check [GitHub Docs](https://docs.github.com)
- Review [Git Basics](https://git-scm.com/book)
- Open an issue in the repository

---

**Congratulations! Your Railvaani repository is now on GitHub! 🎉**

