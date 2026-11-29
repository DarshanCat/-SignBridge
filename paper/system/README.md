# SignBridge system paper (IEEE conference format)

`main.tex` is a single self-contained file: IEEEtran two-column conference format, TikZ architecture figure, six tables, an inline bibliography (no `.bib` file, no BibTeX run).

## Overleaf

1. New Project, Blank Project.
2. Replace the contents of `main.tex` with this file. Compiler: pdfLaTeX. IEEEtran is built into Overleaf, so no other file is needed.
3. Recompile twice (references and the figure number settle on the second run).

Locally the paper compiles to 5 pages with MiKTeX (the `ot1ptm.fd` of the parent `paper` folder is needed there, as for the other paper).

## Before submission

- Every reference is written from memory and marked `% VERIFY`: check title, authors, venue, year, pages and DOI against the publisher page, and delete an entry and its sentence if it cannot be confirmed.
- Search for blue `[...]` placeholders (author email, ISL-CSLTR citation, related work on sign generation, availability statement, acknowledgments).
- Choose the target conference and re-check the page limit and template against its author instructions; nothing here claims compliance with a specific venue.
- Every number comes from `docs/evaluation/` and `docs/*.md`; all INCLUDE results are labelled "authors' predefined split, signer independence not verified".
- The separate paper in `paper/main.tex` is a different, narrower study (offline accuracy against webcam accuracy).
