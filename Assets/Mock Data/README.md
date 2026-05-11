# Prime Mock Data Bundle V2

Replace the old mock data files with these files.

Place them in:

`Assets/Mock Data/`

Keep employee photos inside:

`Assets/Mock Data/Images/`

Notes:
- This file uses `imageFileBaseName`, so the image extension can be `.jpg`, `.png`, `.webp`, etc.
- If the app shows a missing image, check that the image file name matches `imageFileBaseName`.
- Removed placeholder/demo employee records should not be re-added. If an image is missing, the app falls back to a clean placeholder image.
- Replace the previous `prime-mock-data.json` and `primeMockData.ts` with these new files.
