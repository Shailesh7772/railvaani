# Contributing to Railvaani

Thank you for your interest in contributing to Railvaani! This document provides guidelines and instructions for contributing to the project.

## 🤝 How to Contribute

### Reporting Bugs

1. Check if the bug has already been reported in [Issues](https://github.com/yourusername/railvaani/issues)
2. If not, create a new issue with:
   - Clear title and description
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots (if applicable)
   - Environment details (OS, Node.js version, etc.)

### Suggesting Features

1. Check existing feature requests
2. Create a new issue with:
   - Clear description of the feature
   - Use case and benefits
   - Possible implementation approach

### Code Contributions

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. **Make your changes**
   - Follow code style guidelines
   - Write/update tests
   - Update documentation
4. **Commit your changes**
   ```bash
   git commit -m "feat: add new feature description"
   ```
5. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```
6. **Create a Pull Request**

## 📝 Code Style Guidelines

### TypeScript/JavaScript

- Use TypeScript for type safety
- Follow ESLint configuration
- Use meaningful variable and function names
- Add JSDoc comments for public functions
- Keep functions small and focused

### Python

- Follow PEP 8 style guide
- Use type hints where possible
- Add docstrings to functions and classes
- Keep functions under 50 lines when possible

### Git Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes (formatting)
- `refactor:` Code refactoring
- `test:` Adding or updating tests
- `chore:` Maintenance tasks

Example:
```
feat: add Hindi language support for TTS
fix: resolve broadcast connection timeout issue
docs: update API documentation
```

## 🧪 Testing

Before submitting a PR:

1. **Frontend Testing**
   ```bash
   npm run lint
   npm run build
   ```

2. **Backend Testing**
   ```bash
   cd python-services
   python -m pytest tests/
   ```

3. **Manual Testing**
   - Test the feature thoroughly
   - Test edge cases
   - Test on different browsers/devices

## 📚 Documentation

- Update README.md if adding new features
- Add JSDoc/Python docstrings
- Update API documentation if changing endpoints
- Add examples if applicable

## 🎯 Areas for Contribution

- **New Language Support**: Add translations and TTS voices
- **UI/UX Improvements**: Enhance user interface
- **Performance**: Optimize translation and TTS speed
- **Testing**: Add unit and integration tests
- **Documentation**: Improve docs and examples
- **Bug Fixes**: Fix reported issues

## ❓ Questions?

Feel free to:
- Open a discussion in [GitHub Discussions](https://github.com/yourusername/railvaani/discussions)
- Contact maintainers via issues
- Check existing documentation

Thank you for contributing to Railvaani! 🚄🌍

