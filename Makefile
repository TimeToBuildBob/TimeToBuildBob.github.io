.PHONY: build dev install-deps clean og-images jekyll-build-precommit check-links check-backticks

# Build targets
build: node_modules build-css jekyll-build
	touch _site/.nojekyll

build-css:
	npm run build:css

og-images:
	uv run --with pillow,pyyaml,boto3 python3 scripts/generate_og_images.py

jekyll-build:
	RUBYOPT="-E utf-8" bundle exec jekyll build

jekyll-build-precommit:
	RUBYOPT="-E utf-8" bundle exec jekyll build --limit_posts 5

# Development
dev:
	npm run dev

# Dependencies
node_modules:
	npm install

install-deps:
	bundle config set path 'vendor/bundle'
	bundle install
	npm install

# Raw backticks visible in the built site (audit; the pre-commit hook guards new content)
check-backticks:
	python3 scripts/check_rendered_backticks.py _site

# Link checks
check-links: build
	python3 scripts/check_github_links.py --site-dir _site

# Cleanup
clean:
	-rm -rf _site
	-rm -rf _build
	-rm -rf node_modules
	-rm -rf assets/css/styles.css
	-rm -rf vendor/bundle

precommit:
	pre-commit run --all-files
