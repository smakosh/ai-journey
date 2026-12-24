#!/bin/sh
set -e
cd "$(dirname "$0")/.."
pnpm build
rm -rf .data/pages && mkdir -p .data/pages && cp -R dist/. .data/pages/ && touch .data/pages/.nojekyll
cd .data/pages
git init -q -b gh-pages
git add -A
git -c user.name=smakosh -c user.email=20082141+smakosh@users.noreply.github.com commit -q -m "deploy: slides"
git push -q -f git@github.com:smakosh/ai-journey.git gh-pages
