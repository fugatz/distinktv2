#!/bin/bash
# Script to import directors from a Google Sheets CSV file

# Check if a file path is provided
if [ "$#" -ne 1 ]; then
    echo "Usage: $0 <csv_file_path>"
    exit 1
fi

CSV_FILE="$1"

# Check if the file exists
if [ ! -f "$CSV_FILE" ]; then
    echo "Error: File '$CSV_FILE' not found!"
    exit 1
fi

# Extract filename without path for printing purposes
FILENAME=$(basename "$CSV_FILE")
echo "Importing directors from $FILENAME..."

# Create a temporary file with Google Sheets CSV formatting removed
TMP_FILE="/tmp/directors_cleaned.csv"

# Skip the first 2 rows (Google Sheets often has empty rows at the top)
# And ensure proper CSV formatting
tail -n +3 "$CSV_FILE" > "$TMP_FILE"

# Run the import script with the cleaned file
node --import tsx server/scripts/import-directors.ts "$TMP_FILE"

# Clean up
rm "$TMP_FILE"

echo "Import process completed!"