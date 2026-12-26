#!/usr/bin/env bash
# Removes everything that belongs to the Indonesian edition from a copy of this project
# before deploying the English edition to its own domain.
# Run from the project root:   bash scripts/prepare-en-deploy.sh
set -euo pipefail
echo "Removing Indonesian-edition payment, AI and packaging files…"
rm -f  api/tripay-callback.js api/tripay-create-transaction.js api/tripay-payment-methods.js api/ai-proxy.js api/polar-create-checkout.js api/polar-webhook.js
rm -f  tripay-create-transaction.js api-ai-proxy.js          # stray root copies
rm -f  qris.jpeg master_kotoba.json faq.html kontak.html contact.html
rm -f  SNIPPET_app_navigateTo.js SNIPPET_index_head.html SNIPPET_index_nav.html SNIPPET_index_page.html SNIPPET_index_script.html
rm -rf apk
rm -rf legal-drafts   # drafts contain [PLACEHOLDERS] — publish them only after review (see legal-drafts/README.txt)
echo "Done. Left in api/: $(ls api | tr '\n' ' ')"
