#!/bin/bash

# Check if a file path is provided
if [ "$#" -ne 1 ]; then
    echo "Usage: ./import-directors.sh <path-to-csv-file>"
    exit 1
fi

# Run the TypeScript file with tsx
npx tsx server/scripts/import-directors.ts "$1"