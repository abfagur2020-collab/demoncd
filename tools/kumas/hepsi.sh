#!/usr/bin/env bash
# Butun urunleri paralel dok. Kullanim: bash hepsi.sh <python> <onizleme klasoru> [urunler...]
PY=$1; S=$2; shift 2; export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
for g in ${@:-manken bluz body fermuarli palazzo yuruyus balon}; do "$PY" dok.py $g ../../public/models/$g.glb "$S/$g.jpg" 2>&1 | tail -3 & done; wait
