# Accessibility

The target is [WCAG 2.2](https://www.w3.org/TR/WCAG22/), level AA. This page says what has been checked. It is not a certificate.

## Checked automatically on every change

- Every section and the main dialogs pass the [axe](https://github.com/dequelabs/axe-core) rules for WCAG 2.0, 2.1 and 2.2 at levels A and AA, in the light and the dark theme, on a desktop and two phone sizes.
- An entry can be added with the keyboard alone. Focus returns to the button that opened the form.
- Moving to another section puts the focus on its heading and changes the page title.
- At a width of 320 pixels, which equals 400% zoom on a laptop, no page needs sideways scrolling in any of the three languages.

## Built in

- Colour is never the only signal. Every bar and dot has a label and a number.
- The six category colours were tested for the common kinds of colour blindness in both themes.
- Sizes follow the font size set in the browser. Animations stop when the system asks for less motion.
- The page language changes with the interface, so a screen reader can choose the right voice.
- Word files use real tables with repeated header rows and set the proofing language.

## Known gaps

- Nobody who uses a screen reader, a switch or voice control has tested the app yet. Automated rules find only part of the problems.
- Few screen readers have a Kazakh voice. We do not know how well they read the Kazakh interface.
- Printed pages and PDF files come from the browser. Their accessibility depends on the browser.

If something is hard to use, please [tell us](https://github.com/balymmmsn-netizen/social-pedagogue-assistant/issues/new?template=bug.yml). Accessibility problems are treated as bugs.
