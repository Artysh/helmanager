# Contributing to Helmanager

First off, thank you for considering contributing to Helmanager! 🎉

It's people like you that make Helmanager such a great tool for the Kubernetes community.

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [How Can I Contribute?](#how-can-i-contribute)
- [Development Setup](#development-setup)
- [Pull Request Process](#pull-request-process)
- [Style Guidelines](#style-guidelines)
- [Community](#community)

## 📜 Code of Conduct

This project and everyone participating in it is governed by our Code of Conduct. By participating, you are expected to uphold this code. Please be respectful and constructive in all interactions.

## 🤝 How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check existing issues to avoid duplicates.

When you create a bug report, include as many details as possible:

- **Use a clear and descriptive title**
- **Describe the exact steps to reproduce the problem**
- **Provide specific examples**
- **Describe the behavior you observed and what you expected**
- **Include screenshots if relevant**
- **Include your environment details** (OS, Node version, browser, etc.)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion:

- **Use a clear and descriptive title**
- **Provide a detailed description of the proposed feature**
- **Explain why this enhancement would be useful**
- **Include mockups or examples if applicable**

### Your First Code Contribution

Unsure where to begin? Look for issues labeled:

- `good first issue` - Simple issues perfect for newcomers
- `help wanted` - Issues where we need community help
- `documentation` - Improvements to our docs

### Pull Requests

We actively welcome your pull requests!

1. Fork the repo and create your branch from `main`
2. If you've added code that should be tested, add tests
3. If you've changed APIs, update the documentation
4. Ensure the test suite passes
5. Make sure your code lints
6. Issue that pull request!

## 🛠️ Development Setup

### Prerequisites

- Node.js 20 LTS or higher
- pnpm 10+ (install with `npm install -g pnpm` or `corepack enable`)
- Docker and Docker Compose (recommended)
- Git

### Quick Setup with Docker (Recommended)

The fastest way to get started:

```bash
# 1. Fork and clone
git clone https://github.com/YOUR_USERNAME/helmanager.git
cd helmanager

# 2. Copy environment file
cp .env.example .env

# 3. Start everything with Docker Compose
docker-compose up
```

That's it! Open http://localhost:3000 in your browser.

Docker will automatically:
- Install all dependencies with pnpm
- Start PostgreSQL and Redis
- Run database migrations
- Seed demo users
- Start the app and worker with hot reload

### Manual Setup (Without Docker)

If you prefer to run services locally:

1. **Fork and clone the repository**

```bash
git clone https://github.com/YOUR_USERNAME/helmanager.git
cd helmanager
```

2. **Install dependencies**

```bash
pnpm install
```

3. **Set up environment variables**

```bash
cp .env.example .env
# Edit .env and update values as needed
```

4. **Start required services**

```bash
# Option A: Use Docker for services only
docker-compose up postgres redis

# Option B: Install and run locally
# macOS with Homebrew:
brew install postgresql@15 redis
brew services start postgresql@15
brew services start redis
```

5. **Run database migrations**

```bash
pnpm exec prisma migrate dev
pnpm exec prisma generate
pnpm run db:seed
```

6. **Start the development servers**

```bash
# Terminal 1: Next.js dev server
pnpm dev

# Terminal 2: Background worker
pnpm run jobs:worker
```

7. **Access the application**

Open http://localhost:3000 in your browser.

### Running Tests

```bash
# Unit tests
pnpm test

# E2E tests
pnpm run test:e2e

# Type checking
pnpm run type-check

# Linting
pnpm lint
```

## 🔄 Pull Request Process

1. **Create a feature branch**

```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/your-bug-fix
```

2. **Make your changes**

- Write clear, concise commit messages
- Follow the coding style guidelines
- Add tests for new features
- Update documentation as needed

3. **Commit your changes**

We use [Conventional Commits](https://www.conventionalcommits.org/):

```bash
git commit -m "feat: add new feature"
git commit -m "fix: resolve bug in component"
git commit -m "docs: update README"
git commit -m "chore: update dependencies"
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

4. **Push to your fork**

```bash
git push origin feature/your-feature-name
```

5. **Open a Pull Request**

- Fill out the PR template
- Link any related issues
- Request review from maintainers
- Be responsive to feedback

### PR Review Process

- At least one maintainer review is required
- All CI checks must pass
- Conflicts must be resolved
- Documentation must be updated if needed

## 📝 Style Guidelines

### TypeScript/JavaScript

- Use TypeScript strict mode
- No `any` types without justification
- Prefer functional components and hooks
- Use meaningful variable names
- Add JSDoc comments for complex functions

```typescript
// Good
interface User {
  id: string;
  name: string;
  email: string;
}

function getUserById(id: string): Promise<User | null> {
  // Implementation
}

// Bad
function getUser(x: any): any {
  // Implementation
}
```

### React Components

- Use functional components
- Use hooks for state and effects
- Keep components small and focused
- Use TypeScript interfaces for props

```typescript
// Good
interface ButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export function Button({ label, onClick, disabled = false }: ButtonProps) {
  return (
    <button onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
}
```

### File Structure

```
components/
  ├── ui/              # Reusable UI components
  ├── dashboard/       # Dashboard-specific components
  ├── editor/          # Editor components
  └── ...

app/
  ├── (dashboard)/     # Dashboard routes
  ├── api/            # API routes
  └── auth/           # Auth pages

lib/
  ├── auth/           # Auth utilities
  ├── github/         # GitHub integration
  └── ...
```

### CSS/Styling

- Use Tailwind CSS utility classes
- Follow mobile-first responsive design
- Use theme variables for colors
- Maintain dark mode compatibility

```tsx
// Good
<div className="flex items-center gap-2 p-4 bg-slate-900 dark:bg-slate-950">
  <span className="text-sm text-blue-400">Hello</span>
</div>
```

### Git Commit Messages

- Use present tense ("Add feature" not "Added feature")
- Use imperative mood ("Move cursor to..." not "Moves cursor to...")
- Limit first line to 72 characters
- Reference issues and pull requests

```
feat: add drag and drop to dashboard

- Implement @dnd-kit for dashboard widgets
- Add persistent layout storage
- Update documentation

Closes #123
```

## 🧪 Testing Guidelines

### Unit Tests

- Test individual functions and components
- Use descriptive test names
- Test edge cases and error handling
- Aim for high coverage (>80%)

```typescript
describe('parseYaml', () => {
  it('should parse valid YAML', () => {
    const result = parseYaml('key: value');
    expect(result).toEqual({ key: 'value' });
  });

  it('should throw error for invalid YAML', () => {
    expect(() => parseYaml('invalid: : yaml')).toThrow();
  });
});
```

### Integration Tests

- Test component interactions
- Test API endpoints
- Test database operations
- Use test database for integration tests

### E2E Tests

- Test critical user flows
- Test authentication
- Test file editing workflow
- Test repository connection

## 📚 Documentation

Good documentation is crucial! When contributing:

- Update README.md if you change setup or features
- Update relevant docs in `docs/` folder
- Add JSDoc comments to complex functions
- Update API documentation if you change endpoints
- Add examples for new features

## 🌐 Community

### Getting Help

- **GitHub Discussions**: Ask questions and share ideas
- **GitHub Issues**: Report bugs and request features
- **Email**: support@sentralops.com for commercial support

### Recognition

Contributors will be:
- Listed in our README
- Credited in release notes
- Given a shoutout on social media (with permission)

## 📈 Development Workflow

1. **Check existing issues** - Avoid duplicate work
2. **Discuss major changes** - Open an issue first
3. **Keep PRs focused** - One feature/fix per PR
4. **Write tests** - Ensure code quality
5. **Update docs** - Keep documentation current
6. **Request review** - Get feedback from maintainers
7. **Address feedback** - Iterate based on reviews
8. **Merge!** - Celebrate your contribution! 🎉

## 🎯 Priority Areas

We especially welcome contributions in these areas:

- **Testing**: Improve test coverage
- **Documentation**: Tutorials, guides, examples
- **Accessibility**: Make the UI more accessible
- **Performance**: Optimization improvements
- **Internationalization**: Multi-language support
- **Integration**: GitLab, Bitbucket, other VCS
- **Features**: See our roadmap in README

## ⚖️ License

By contributing, you agree that your contributions will be licensed under the MIT License.

## 🙏 Thank You!

Your contributions make Helmanager better for everyone. We appreciate your time and effort!

---

**Questions?** Open an issue or reach out to the maintainers.

**Happy coding!** 🚀

