# Changelog

## [1.8.0](https://github.com/jra-labs/jra/compare/v1.7.0...v1.8.0) (2026-12-16)


### Features

* **doctor:** affiche uniquement le numéro de version ([#65](https://github.com/jra-labs/jra/issues/65)) ([d3e893c](https://github.com/jra-labs/jra/commit/d3e893cb11c77919c082e77e7e068519bb61014bde46de2861baef298f33fd5f))

## [1.7.0](https://github.com/jra-labs/jra/compare/v1.6.1...v1.7.0) (2026-12-16)


### Features

* **doctor:** affichage compact sans symbole répété par ligne ([#63](https://github.com/jra-labs/jra/issues/63)) ([4772ba3](https://github.com/jra-labs/jra/commit/4772ba322716e2f2f9f331df8cb5039c6e9b0ed076e0e78d17621cd40802f434))

## [1.6.1](https://github.com/jra-labs/jra/compare/v1.6.0...v1.6.1) (2026-12-16)


### Bug Fixes

* **ci:** quote if expression containing colon in ci.yml ([#61](https://github.com/jra-labs/jra/issues/61)) ([3485d25](https://github.com/jra-labs/jra/commit/3485d25a11af03c3a8079714874c80ce05393afc0fdf0e8dc3cd858bb0baf984))

## [1.6.0](https://github.com/jra-labs/jra/compare/v1.5.2...v1.6.0) (2026-12-16)


### Features

* **cli:** ajoute la commande jra doctor pour vérifier gh, vercel et neon ([#59](https://github.com/jra-labs/jra/issues/59)) ([5337ac6](https://github.com/jra-labs/jra/commit/5337ac6ccd667acb8ab0568f7457b38b718e318c3e84030ada62162896a98929))

## [1.5.2](https://github.com/jra-labs/jra/compare/v1.5.1...v1.5.2) (2026-12-15)


### Bug Fixes

* **ci:** garde le checkout dans le job release-please ([#55](https://github.com/jra-labs/jra/issues/55)) ([9219eb6](https://github.com/jra-labs/jra/commit/9219eb6d10661a2394f4f103295233801dcfa559001d470ba33221dcc6a7fb7f))


### Performance Improvements

* **cli:** lance le check de mise a jour en arriere-plan ([#48](https://github.com/jra-labs/jra/issues/48)) ([69ebb3a](https://github.com/jra-labs/jra/commit/69ebb3a2b5028c5d261694e9ebedf5b54d4fcae92ba280373695f25d29f6a9d7))


### Reverts

* **ci:** supprime l'action composite locale ([#57](https://github.com/jra-labs/jra/issues/57)) ([0ab38f7](https://github.com/jra-labs/jra/commit/0ab38f7e6c1e522ed5cccbd3ea4b89ea8a310e3bec5ed393374c1f379746333f))

## [1.5.1](https://github.com/jra-labs/jra/compare/v1.5.0...v1.5.1) (2026-12-15)


### Bug Fixes

* **cli:** ne plus afficher la notification de mise à jour lors de jra upgrade/update ([#35](https://github.com/jra-labs/jra/issues/35)) ([b27dc09](https://github.com/jra-labs/jra/commit/b27dc09563eb5ac9b66945d89849598d0dbfab5d69d03ab4a7412bb9798257a0))

## [1.5.0](https://github.com/jra-labs/jra/compare/v1.4.1...v1.5.0) (2026-12-15)


### Features

* affiche la version courante dans l'aide (-h) ([#30](https://github.com/jra-labs/jra/issues/30)) ([3d45ac2](https://github.com/jra-labs/jra/commit/3d45ac2df251f2662ef365640baa5c5546240066d0c39a9d41385f94ce495790))


### Bug Fixes

* **delete:** supprime la ligne « copier » du prompt de confirmation ([#32](https://github.com/jra-labs/jra/issues/32)) ([d4af929](https://github.com/jra-labs/jra/commit/d4af9292d88504847543ca09abfdeb6ccbf89312de7b47015f3930e82a1d087d))

## [1.4.1](https://github.com/jra-labs/jra/compare/v1.4.0...v1.4.1) (2026-12-15)


### Bug Fixes

* **cli:** check de version via GitHub Releases API au lieu du registre npm ([#27](https://github.com/jra-labs/jra/issues/27)) ([7a0391a](https://github.com/jra-labs/jra/commit/7a0391ae364b477961a7dbeb66ee747d92a92e798add55e383f579e4ca9d3a5c))

## [1.4.0](https://github.com/Jean-Rouyer-Automobiles/jra/compare/v1.3.0...v1.4.0) (2026-12-15)


### Features

* **cli:** ajoute les commandes jra update et jra upgrade ([#24](https://github.com/Jean-Rouyer-Automobiles/jra/issues/24)) ([b6f1d7e](https://github.com/Jean-Rouyer-Automobiles/jra/commit/b6f1d7efef725eb938c8671abbc50efc92e6eb33adeefe19bd3d3648f09614cf))

## [1.3.0](https://github.com/Jean-Rouyer-Automobiles/jra/compare/v1.2.0...v1.3.0) (2026-12-15)


### Features

* **delete:** nom pré-copié dans le presse-papiers à la confirmation (Ctrl+V pour coller) ([#21](https://github.com/Jean-Rouyer-Automobiles/jra/issues/21)) ([2bb6847](https://github.com/Jean-Rouyer-Automobiles/jra/commit/2bb6847c0e9438e485f38812b60c323ae29dbeb97299d49d8bc8bff2a076e697))

## [1.2.0](https://github.com/Jean-Rouyer-Automobiles/jra/compare/v1.1.0...v1.2.0) (2026-12-15)


### Features

* **delete:** accepte owner/repo comme cible, org par défaut Jean-Rouyer-Automobiles ([#18](https://github.com/Jean-Rouyer-Automobiles/jra/issues/18)) ([eba49a9](https://github.com/Jean-Rouyer-Automobiles/jra/commit/eba49a94af2fc9af232fc5c61d2af81dc49e5165d32785271a8f562fc041e73c))

## [1.1.0](https://github.com/Jean-Rouyer-Automobiles/jra/compare/v1.0.2...v1.1.0) (2026-12-15)


### Features

* **cli:** vérifie au lancement si une nouvelle version est disponible et propose l'upgrade ([#15](https://github.com/Jean-Rouyer-Automobiles/jra/issues/15)) ([30f7a27](https://github.com/Jean-Rouyer-Automobiles/jra/commit/30f7a2737a122d80696dc814ff2cba8f9148a9f5f45b514cdf2a49b4774cff79))

## [1.0.2](https://github.com/Jean-Rouyer-Automobiles/jra/compare/v1.0.1...v1.0.2) (2026-12-15)


### Bug Fixes

* **cli:** compile le TypeScript en dist/ pour supporter l'installation dans node_modules ([#12](https://github.com/Jean-Rouyer-Automobiles/jra/issues/12)) ([7abf75c](https://github.com/Jean-Rouyer-Automobiles/jra/commit/7abf75cd699d73cfc1750c245012e7d7b312c4b985ed1f63be2c96af6a9f0282))

## [1.0.1](https://github.com/Jean-Rouyer-Automobiles/jra/compare/v1.0.0...v1.0.1) (2026-12-15)


### Bug Fixes

* publie le package dans le workflow release-please quand une release est créée ([#8](https://github.com/Jean-Rouyer-Automobiles/jra/issues/8)) ([736c8fd](https://github.com/Jean-Rouyer-Automobiles/jra/commit/736c8fd0db7c2139340aa1ec746b33aa7cf6018150b37c6919d6971d06ef3920))

## 1.0.0 (2026-12-15)


### Features

* ajoute la commande jra delete (dépôt GitHub, projet Vercel, intégrations Vercel) ([7bb3162](https://github.com/Jean-Rouyer-Automobiles/jra/commit/7bb31623454360daed081fee39a841230725fc1cb3138677ca5dc2c41a4c87e1))
* ajoute release-please (config, manifest, workflow) ([#6](https://github.com/Jean-Rouyer-Automobiles/jra/issues/6)) ([e31da40](https://github.com/Jean-Rouyer-Automobiles/jra/commit/e31da4027e49e51ef12102061a189550bde0aeae466e4d37f4f9ed893a85c389))
* CI GitHub Actions + publication GitHub Packages ([b78b11f](https://github.com/Jean-Rouyer-Automobiles/jra/commit/b78b11f642234d0f0b2b4131fe60b8d97a97df05273a290146001a9db9cb8b1d))
* CI GitHub Actions + publication GitHub Packages (@jean-rouyer-automobiles/cli) ([6cd7233](https://github.com/Jean-Rouyer-Automobiles/jra/commit/6cd7233c54536835727c293277deba3f1727abe5f48902b80badc9e67b01bc14))
* CLI jra v1 — dispatcher lazy, commandes help/new/deploy/env ([3365b56](https://github.com/Jean-Rouyer-Automobiles/jra/commit/3365b566668833934aa14affd13fa5697b49eaf139d6fe79ce5b4a92e4b4cac3))
* CLI jra v1 — dispatcher lazy, commandes help/new/deploy/env ([d654f4e](https://github.com/Jean-Rouyer-Automobiles/jra/commit/d654f4e9686d818b1b99b0dd6f53c4757f178dfd86330ff0384890bf287859bc))
* commande jra delete (dépôt GitHub, projet Vercel, intégrations Vercel) ([4900b28](https://github.com/Jean-Rouyer-Automobiles/jra/commit/4900b28bbd1f31f212268b9a5845b2e822c18631cc3fad262f5f13ca8cfdfb9a))


### Bug Fixes

* **ci:** checkout la branche head de la PR au lieu du merge ref ([24850d1](https://github.com/Jean-Rouyer-Automobiles/jra/commit/24850d17b9f41818feeec503b9a6bd90108f74098ee817dd98d67bcbb2c20271))
* **ci:** init runner git en SHA-256 (miroir git SHA-256) + checkout branche head ([8754bd8](https://github.com/Jean-Rouyer-Automobiles/jra/commit/8754bd88998000f117905b53b02b08a020ae0d228e30d135cb3c96072f355ea3))
