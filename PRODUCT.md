# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML, CSS and JavaScript. No framework, no build step. Deploy target: GitHub Pages.

## Users

Re-identification, multi-object tracking and computer vision researchers. They evaluate whether a dataset fits their work, download it or request access on Zenodo, and cite it in a paper.

## Product Purpose

The site of two datasets from the same fixed camera over St. Anthony's Channel. Each dataset has its own page, and the header switch (ReID | MOT) moves between them. The site root redirects to the ReID page.

- `reid/`: "Saint Anthony's Channel ReID v1.1". It tells a researcher what the dataset contains, shows real crops, explains the evaluation protocol, and sends the researcher to the restricted Zenodo record.
- `mot/`: "Saint Anthony's Channel MOT v2.0". It tells a researcher what the sequences contain, shows short clips of the hard cases with ground-truth boxes and IDs, documents the annotation format and conventions, and sends the researcher to the two open Zenodo records.

Success: a researcher understands a dataset, gets it, and cites it correctly.

Planned URL: `https://mf1999.github.io/sac-datasets/` (the GitHub repo is renamed from `sac-reid-page`).

## Positioning

Vessel re-identification from one fixed camera over a narrow channel near Šibenik, Croatia. The ReID test split comes from the hand-annotated ground truth of 84 sequences of the MOT dataset. The benchmark protocol uses a time gap and a position change, because a standard Market-1501 evaluator gives scores that are too high.

## Capabilities and Constraints

- ReID sections: sample gallery, overview, statistics, download, license, citation, contact, funding.
- MOT sections: clips, overview, statistics, annotation format, download, license, citation, contact, funding. No tracker results, scores, benchmark numbers or paper claims on the MOT page; the paper shows only as "submitted", with the title and the wording of the README of `mf1999/sac-vessel-tracking`.
- MOT example clips: six short clips on one stage, played in turn, one per difficulty kind (crossing, overlapping boxes, split detection, long detection gap, short detection dropout, re-appearance), ground-truth boxes and IDs only, in `assets/mot/clips/`. No static frames on the MOT page apart from video posters.
- Shared blocks: authors, acknowledgment, logos, license terms, related dataset, contact, funding and affiliations are the same on both pages, marked `<!-- shared:NAME -->`. `python3 tools/check_shared.py` fails when they drift.
- Gallery: `samples.json` with `{file, class, pid}`. Filter by vessel class. A click on a crop shows the other views of the same pid.
- Vessel classes in the gallery come from `vessel_classes/per_identity*.csv` (automatic labels). The release does not contain class labels.
- Gallery exclusions: pid 1207 (masked person), pids 104 and 260 (readable sail numbers).
- Open decisions (MOT): release date (the Zenodo record is not published yet), clip files and captions. Show them as visible placeholders until the user gives values.

## Brand Commitments

- Names: "Saint Anthony's Channel ReID" v1.1 and "Saint Anthony's Channel MOT" v2.0 (Kanal sv. Ante). The header brand is "Saint Anthony's Channel".
- Author: Matej Fabijanić, University of Zagreb, Faculty of Electrical Engineering and Computing.
- Footage source: Martinska Research Station, Ruđer Bošković Institute.
- License: CC BY-NC 4.0 for both (ReID v1.0: CC BY 4.0). License holders: University of Zagreb Faculty of Electrical Engineering and Computing and Ruđer Bošković Institute.
- Contact: matej.fabijanic@fer.hr (or labust@fer.hr).

## Evidence on Hand

- ReID release docs: `~/github/AnalizaDinamicnihScena/SibenikReID/release_docs/` (README.md, LICENSE.txt, CITATION.cff).
- MOT release docs: the release upload folder (README.md, LICENSE.txt, CITATION.cff, sequences.csv, split.csv, MD5SUMS.txt). MOT DOIs 10.5281/zenodo.25518926 (train and val) and 10.5281/zenodo.25518804 (test) from `~/github/AnalizaDinamicnihScena/DATA_README.md`.
- Crops and `version.json`: `~/github/AnalizaDinamicnihScena/SibenikReID/release/SaintAnthonysChannelReID_v1.1/`.
- No reference results or protocol code on the page yet. Do not invent scores.

## Product Principles

1. Facts from the release docs only. No invented numbers or claims.
2. Real crops (ReID) and real clips (MOT) are the main evidence of each dataset.
3. The license limits and the access path are clear before the download.
4. The citation is ready to copy.
