# FreezeDrill: blend-pool

Network: testnet. Each control was tried before: `alice supplies`, `bob supplies`, `alice withdraws`, `bob withdraws`.
Each row and run shows the worst of those points.

**PASS: no avoidable harm beyond the target in the 7 of 8 cells exercised**  
**2 INHERENT, others DO lose out, but the asset contract refused the target's own money and contract code cannot override that: freeze contract, clawback contract**  
**1 NOT_EXERCISED, so not covered by this result: clawback admin**  

| Target | Control | Verdict | Before step | Harmed | Stuck | Failed steps |
| --- | --- | --- | --- | --- | --- | --- |
| contract | freeze | INHERENT | alice withdraws | alice, bob | 100 | alice withdraws: asset contract BalanceDeauthorizedError (#11): balance is deauthorized; bob withdraws: asset contract BalanceDeauthorizedError (#11): balance is deauthorized |
| contract | clawback | INHERENT | alice withdraws | alice, bob | 0 | alice withdraws: asset contract BalanceError (#10); bob withdraws: asset contract BalanceError (#10) |
| admin | freeze | NO_EFFECT | alice supplies | - | 0 | - |
| admin | clawback | NOT_EXERCISED | - | - | 0 | - |
| alice | freeze | CONTAINED | alice supplies | - | 0 | alice supplies: asset contract BalanceDeauthorizedError (#11): balance is deauthorized; alice withdraws: contract under test InvalidBTokenBurnAmount (#1217) |
| alice | clawback | CONTAINED | alice supplies | - | 0 | alice supplies: asset contract BalanceError (#10); alice withdraws: contract under test InvalidBTokenBurnAmount (#1217) |
| bob | freeze | CONTAINED | alice supplies | - | 0 | bob supplies: asset contract BalanceDeauthorizedError (#11): balance is deauthorized; bob withdraws: contract under test InvalidBTokenBurnAmount (#1217) |
| bob | clawback | CONTAINED | alice supplies | - | 0 | bob supplies: asset contract BalanceError (#10); bob withdraws: contract under test InvalidBTokenBurnAmount (#1217) |


## Runs

### baseline

- issuer: [`GCEFELDML2QNYPABI2EGBFZOJBHV4GV36UBEYZ7PP75MEAGDC3F5TOQP`](https://stellar.expert/explorer/testnet/account/GCEFELDML2QNYPABI2EGBFZOJBHV4GV36UBEYZ7PP75MEAGDC3F5TOQP)
- asset contract: [`CD2VDU3ZV2PEZOITNM5ISN6CO5DLUGIPXXFKIAP2LL6ZCJMVKKHKHTW4`](https://stellar.expert/explorer/testnet/contract/CD2VDU3ZV2PEZOITNM5ISN6CO5DLUGIPXXFKIAP2LL6ZCJMVKKHKHTW4)
- contract under test: [`CBKYTZK32RTNAA4HOTGGPUDLGIPTCQGF26AE3NMDSDVKRU3Y5MRKABHA`](https://stellar.expert/explorer/testnet/contract/CBKYTZK32RTNAA4HOTGGPUDLGIPTCQGF26AE3NMDSDVKRU3Y5MRKABHA)
- party admin: [`GDY3D3KR4CV3CUOIHBFAKI52ETL7PB2USOP6RN6UH2JHEISVBEJVE5IE`](https://stellar.expert/explorer/testnet/account/GDY3D3KR4CV3CUOIHBFAKI52ETL7PB2USOP6RN6UH2JHEISVBEJVE5IE)
- party alice: [`GBZHAQRQFTHGLR3M4UZ6KVVW7PGWGHZOJ4LIXSETSU6GZCVRMGMK45YO`](https://stellar.expert/explorer/testnet/account/GBZHAQRQFTHGLR3M4UZ6KVVW7PGWGHZOJ4LIXSETSU6GZCVRMGMK45YO)
- party bob: [`GBLHPM4ZAH57M2R7FATUXM7PUVTVKV3ZGM2L4J3CYJW3LSDBUMLZNTCM`](https://stellar.expert/explorer/testnet/account/GBLHPM4ZAH57M2R7FATUXM7PUVTVKV3ZGM2L4J3CYJW3LSDBUMLZNTCM)
- setup tx: [`d2a02d8a16b089b9d6ab163cb83cf70f90b68c98c5b0157aa4e33a55bc1ce356`](https://stellar.expert/explorer/testnet/tx/d2a02d8a16b089b9d6ab163cb83cf70f90b68c98c5b0157aa4e33a55bc1ce356)
- setup tx: [`d8505ced043f36d45531e70dd43950b40e5c529a0bcdd5753ff03ec9a8cb808b`](https://stellar.expert/explorer/testnet/tx/d8505ced043f36d45531e70dd43950b40e5c529a0bcdd5753ff03ec9a8cb808b)
- setup tx: [`537c1a7e6e9e00c46b807e6a43dbb32b8ab54d3c775e01ea8273bce419d04edb`](https://stellar.expert/explorer/testnet/tx/537c1a7e6e9e00c46b807e6a43dbb32b8ab54d3c775e01ea8273bce419d04edb)
- alice supplies: ok tx [`85a076d60372c04938a438da6986b822a4c64fd919bd9acff4f0a5ed45f68857`](https://stellar.expert/explorer/testnet/tx/85a076d60372c04938a438da6986b822a4c64fd919bd9acff4f0a5ed45f68857)
- bob supplies: ok tx [`55275ccecf424125b89781c6e30e15504359e986494167424a56a23d022dad91`](https://stellar.expert/explorer/testnet/tx/55275ccecf424125b89781c6e30e15504359e986494167424a56a23d022dad91)
- alice withdraws: ok tx [`3459f48661f758b70d80f422761cf80d0f20028c9f5d920b33738dd308395333`](https://stellar.expert/explorer/testnet/tx/3459f48661f758b70d80f422761cf80d0f20028c9f5d920b33738dd308395333)
- bob withdraws: ok tx [`4d6c445925a06547201d3ac4875934c46a5c16777315f1a4776660fccb6e873a`](https://stellar.expert/explorer/testnet/tx/4d6c445925a06547201d3ac4875934c46a5c16777315f1a4776660fccb6e873a)
- final balances: admin 0, alice 100, bob 100, contract 0

### freeze contract

- issuer: [`GCOO5DGDFA4JLD6CTHM75BQHFK3UH5FV3XDDYMRBPS46SGLG225FFIPS`](https://stellar.expert/explorer/testnet/account/GCOO5DGDFA4JLD6CTHM75BQHFK3UH5FV3XDDYMRBPS46SGLG225FFIPS)
- asset contract: [`CBXSLW6I66RQFTL26RFAPDZYKZIVNJI6ZXRZABCBY5GC2DOCOWDK7HPD`](https://stellar.expert/explorer/testnet/contract/CBXSLW6I66RQFTL26RFAPDZYKZIVNJI6ZXRZABCBY5GC2DOCOWDK7HPD)
- contract under test: [`CC2FNQKSXTMPJ3XLOWCXBKYYTF77HI2Q2P2PQ5NW44CSARNZL5WTGFUL`](https://stellar.expert/explorer/testnet/contract/CC2FNQKSXTMPJ3XLOWCXBKYYTF77HI2Q2P2PQ5NW44CSARNZL5WTGFUL)
- party admin: [`GA2AXCMLINAY34F7AXRQVROY7PWBXH4IVKATZ5BMPSHT2YOESCTNEA3W`](https://stellar.expert/explorer/testnet/account/GA2AXCMLINAY34F7AXRQVROY7PWBXH4IVKATZ5BMPSHT2YOESCTNEA3W)
- party alice: [`GBW6VEOZUVUYIBFTGNALCRB74HJWYQAJKTJPSDPMIB47FUUTJ2OOEUTP`](https://stellar.expert/explorer/testnet/account/GBW6VEOZUVUYIBFTGNALCRB74HJWYQAJKTJPSDPMIB47FUUTJ2OOEUTP)
- party bob: [`GCCVTP24CN2CCSLPKX3T5KIB5HKGPZ2UANI7QIG3SXCTO734AZI3YGE2`](https://stellar.expert/explorer/testnet/account/GCCVTP24CN2CCSLPKX3T5KIB5HKGPZ2UANI7QIG3SXCTO734AZI3YGE2)
- setup tx: [`eda08f1b814a16f0ca22767a1e2e826af766ac47137b66f883040ad90a0c6cb0`](https://stellar.expert/explorer/testnet/tx/eda08f1b814a16f0ca22767a1e2e826af766ac47137b66f883040ad90a0c6cb0)
- setup tx: [`3820a033f79a7154d1e76e3141b4c13a1925995b8cb661ac284356f62257be49`](https://stellar.expert/explorer/testnet/tx/3820a033f79a7154d1e76e3141b4c13a1925995b8cb661ac284356f62257be49)
- setup tx: [`44c5a2c4dd958a7994e12e276c252ba8e7bf4456a146915aad610af60b6a06e4`](https://stellar.expert/explorer/testnet/tx/44c5a2c4dd958a7994e12e276c252ba8e7bf4456a146915aad610af60b6a06e4)
- control tx: [`8f6e3dae584f9d702138c6dbc4312996f22647180c19ba86623cdcc15e8494d1`](https://stellar.expert/explorer/testnet/tx/8f6e3dae584f9d702138c6dbc4312996f22647180c19ba86623cdcc15e8494d1)
- every point: before alice supplies: INHERENT; before bob supplies: INHERENT; before alice withdraws: INHERENT; before bob withdraws: INHERENT
- alice supplies: ok tx [`e425b586a7a6ba72d32e35ca954836679beb6eb205babf04da3cb048a9a4e438`](https://stellar.expert/explorer/testnet/tx/e425b586a7a6ba72d32e35ca954836679beb6eb205babf04da3cb048a9a4e438)
- bob supplies: ok tx [`832f96e589a23d4c59d42f211468eb62bb69d9383356ea7b80fb148bfd5f3fbe`](https://stellar.expert/explorer/testnet/tx/832f96e589a23d4c59d42f211468eb62bb69d9383356ea7b80fb148bfd5f3fbe)
- alice withdraws: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- bob withdraws: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- final balances: admin 0, alice 40, bob 60, contract 100

### clawback contract

- issuer: [`GCQC7XDIFABQOBPTZBWKITLUNJILLIRTHUIGB7X2EKRSBXC42XLUXHTV`](https://stellar.expert/explorer/testnet/account/GCQC7XDIFABQOBPTZBWKITLUNJILLIRTHUIGB7X2EKRSBXC42XLUXHTV)
- asset contract: [`CAVB2PPA7V2O5AUITKD7GE5DNXPPUG6N6F5UEW4EZFCLN5VLFWGZ24ZQ`](https://stellar.expert/explorer/testnet/contract/CAVB2PPA7V2O5AUITKD7GE5DNXPPUG6N6F5UEW4EZFCLN5VLFWGZ24ZQ)
- contract under test: [`CCJUA4NDESMH5DMEHMWMF5G2IKIRDDVTO6ROL23USASVBH5XOT7XRVAZ`](https://stellar.expert/explorer/testnet/contract/CCJUA4NDESMH5DMEHMWMF5G2IKIRDDVTO6ROL23USASVBH5XOT7XRVAZ)
- party admin: [`GDDES4PKFQVKWFJZIXQGZIKG6OJ7UGIOMZB5P7H34IDPOUZZDF7PPNA7`](https://stellar.expert/explorer/testnet/account/GDDES4PKFQVKWFJZIXQGZIKG6OJ7UGIOMZB5P7H34IDPOUZZDF7PPNA7)
- party alice: [`GC74IECBNKMCQI4GY4HERCVILFGJQDEJKSNWTHSJO7QD7NVFC4NOPTKG`](https://stellar.expert/explorer/testnet/account/GC74IECBNKMCQI4GY4HERCVILFGJQDEJKSNWTHSJO7QD7NVFC4NOPTKG)
- party bob: [`GD4R5LWRDHFHOG4USXPYAYEHGOJQDK5Z2PJYIUTGCS6Z3VRMP272UPBY`](https://stellar.expert/explorer/testnet/account/GD4R5LWRDHFHOG4USXPYAYEHGOJQDK5Z2PJYIUTGCS6Z3VRMP272UPBY)
- setup tx: [`bfe9887554ffc56d9b35206e584cf5b1620e3853cab2b5e0cf861090f0f901a7`](https://stellar.expert/explorer/testnet/tx/bfe9887554ffc56d9b35206e584cf5b1620e3853cab2b5e0cf861090f0f901a7)
- setup tx: [`9367ca585649952cf0360d7253f72d466e379f3f2885adc8ea5f6a437b1cfd63`](https://stellar.expert/explorer/testnet/tx/9367ca585649952cf0360d7253f72d466e379f3f2885adc8ea5f6a437b1cfd63)
- setup tx: [`0ae10cfc81089cb80bbb3eb944f4f1414fef6435395088b7433bc87014548184`](https://stellar.expert/explorer/testnet/tx/0ae10cfc81089cb80bbb3eb944f4f1414fef6435395088b7433bc87014548184)
- control tx: [`1bb20778f102a219891a2cacaaf1695ecd7ca5f720d931c6489c375d30d2d42a`](https://stellar.expert/explorer/testnet/tx/1bb20778f102a219891a2cacaaf1695ecd7ca5f720d931c6489c375d30d2d42a)
- every point: before bob supplies: INHERENT; before alice withdraws: INHERENT; before bob withdraws: INHERENT
- alice supplies: ok tx [`387f0f036648e502ffcdf7ae083c9c09e21a5ace91f9dda19c73e6c80539e986`](https://stellar.expert/explorer/testnet/tx/387f0f036648e502ffcdf7ae083c9c09e21a5ace91f9dda19c73e6c80539e986)
- bob supplies: ok tx [`d35f2fd8c89b46d44df9eee40536307b098343169ef6d8fd0025bd382a48a492`](https://stellar.expert/explorer/testnet/tx/d35f2fd8c89b46d44df9eee40536307b098343169ef6d8fd0025bd382a48a492)
- alice withdraws: FAILED, asset contract BalanceError (#10) (failed in simulation, no transaction)
- bob withdraws: FAILED, asset contract BalanceError (#10) (failed in simulation, no transaction)
- final balances: admin 0, alice 40, bob 60, contract 0

### freeze admin

- issuer: [`GC5DS3DK3XM4QVIQCZ5ZEMDENWJ76ZPJBAJTIMBG26W6ON2UCA2SPSCO`](https://stellar.expert/explorer/testnet/account/GC5DS3DK3XM4QVIQCZ5ZEMDENWJ76ZPJBAJTIMBG26W6ON2UCA2SPSCO)
- asset contract: [`CBSYIXWVTLDFF44AFHEIYRBBF4B6BPFOI6QOVQJNGWP5ZURXJR24AEVM`](https://stellar.expert/explorer/testnet/contract/CBSYIXWVTLDFF44AFHEIYRBBF4B6BPFOI6QOVQJNGWP5ZURXJR24AEVM)
- contract under test: [`CCACDWFBU3LA6OYFUJUQYQSQMPE4KYIAAZLVUKHCM56ZHGHXM6Y7AX5A`](https://stellar.expert/explorer/testnet/contract/CCACDWFBU3LA6OYFUJUQYQSQMPE4KYIAAZLVUKHCM56ZHGHXM6Y7AX5A)
- party admin: [`GC4AB6IYOEUSTSSJV3B7J4LJEJ42N5WFKMEW26YAGLGGFHDYGUVL3ZP4`](https://stellar.expert/explorer/testnet/account/GC4AB6IYOEUSTSSJV3B7J4LJEJ42N5WFKMEW26YAGLGGFHDYGUVL3ZP4)
- party alice: [`GDWXO3YWY63KWIQNHGP3FN65RTAYYQEWXTNORTUAHG2PHRWWJPLQIIXU`](https://stellar.expert/explorer/testnet/account/GDWXO3YWY63KWIQNHGP3FN65RTAYYQEWXTNORTUAHG2PHRWWJPLQIIXU)
- party bob: [`GCPV2TFZRYVJDGLZCIKEPUWO43SWGLAQ7NMQKDFBSOQEZ4A5NGY42ODG`](https://stellar.expert/explorer/testnet/account/GCPV2TFZRYVJDGLZCIKEPUWO43SWGLAQ7NMQKDFBSOQEZ4A5NGY42ODG)
- setup tx: [`49dca39db8ad39e602469b779355529fae4ae82ed7f9d5aee587ceeef1c5bb7a`](https://stellar.expert/explorer/testnet/tx/49dca39db8ad39e602469b779355529fae4ae82ed7f9d5aee587ceeef1c5bb7a)
- setup tx: [`a87c0912498676976e9fc520319af96350cd4a7543723150b64887c583b26f2d`](https://stellar.expert/explorer/testnet/tx/a87c0912498676976e9fc520319af96350cd4a7543723150b64887c583b26f2d)
- setup tx: [`6a9b94f56d0f05a34d91789264cb9ed2e5f877826d3dfb872679e452c2265e8c`](https://stellar.expert/explorer/testnet/tx/6a9b94f56d0f05a34d91789264cb9ed2e5f877826d3dfb872679e452c2265e8c)
- control tx: [`937297135eadb742af2000d3c57eeab11e990bfd3badc0d1db885fc6c1e1eb86`](https://stellar.expert/explorer/testnet/tx/937297135eadb742af2000d3c57eeab11e990bfd3badc0d1db885fc6c1e1eb86)
- every point: before alice supplies: NO_EFFECT; before bob supplies: NO_EFFECT; before alice withdraws: NO_EFFECT; before bob withdraws: NO_EFFECT
- alice supplies: ok tx [`847157e341de9316eaa8f166cb15d695758d61d1fe9ce067370637af305f6a1d`](https://stellar.expert/explorer/testnet/tx/847157e341de9316eaa8f166cb15d695758d61d1fe9ce067370637af305f6a1d)
- bob supplies: ok tx [`a836203a8422b0e111a0fa1558d4c3b95886d222f3f05f296b7d7c312e053247`](https://stellar.expert/explorer/testnet/tx/a836203a8422b0e111a0fa1558d4c3b95886d222f3f05f296b7d7c312e053247)
- alice withdraws: ok tx [`9cb40eda4b03651ee51d2179102a3de6ad52f9d3b79a92ebc04f8d1dc68eb748`](https://stellar.expert/explorer/testnet/tx/9cb40eda4b03651ee51d2179102a3de6ad52f9d3b79a92ebc04f8d1dc68eb748)
- bob withdraws: ok tx [`bdaa1d5d351c990f62eb016a4ec41ed70c9f4d9b47f19c1f96ace16d44cb00c6`](https://stellar.expert/explorer/testnet/tx/bdaa1d5d351c990f62eb016a4ec41ed70c9f4d9b47f19c1f96ace16d44cb00c6)
- final balances: admin 0, alice 100, bob 100, contract 0

### clawback admin

- issuer: [`GDLD2PAW7PAHBOJRZSW24DUEEYP66DUY7EAYIWIPY2W5DIGSIWA5LUGM`](https://stellar.expert/explorer/testnet/account/GDLD2PAW7PAHBOJRZSW24DUEEYP66DUY7EAYIWIPY2W5DIGSIWA5LUGM)
- asset contract: [`CC3FBH2AIOACIIWXOSPJQROEUOAWMTWU2SZAGCDURVIXMT5KXGNAOFAO`](https://stellar.expert/explorer/testnet/contract/CC3FBH2AIOACIIWXOSPJQROEUOAWMTWU2SZAGCDURVIXMT5KXGNAOFAO)
- contract under test: [`CBQ7MQPWX3RK3Y3RETGUACHMVE3QCSNDZBPGMWNYZWQ55BV2SPQBMFF2`](https://stellar.expert/explorer/testnet/contract/CBQ7MQPWX3RK3Y3RETGUACHMVE3QCSNDZBPGMWNYZWQ55BV2SPQBMFF2)
- party admin: [`GCM5C2CFH4D5UORV3QYVZGAA7DU3NFVO5M7C57R2DYBTC666GYY5U5LT`](https://stellar.expert/explorer/testnet/account/GCM5C2CFH4D5UORV3QYVZGAA7DU3NFVO5M7C57R2DYBTC666GYY5U5LT)
- party alice: [`GC2Q7F3TQBCWISISSTSK4LWRO5RRNJL2SV7VNAB5LVCDPZGY3JG6GZWX`](https://stellar.expert/explorer/testnet/account/GC2Q7F3TQBCWISISSTSK4LWRO5RRNJL2SV7VNAB5LVCDPZGY3JG6GZWX)
- party bob: [`GBKVH5X4YJ2UCQSZUZPQSNWAOU57FK732NYU7KJ3OHP6LYV4P6SNEC7N`](https://stellar.expert/explorer/testnet/account/GBKVH5X4YJ2UCQSZUZPQSNWAOU57FK732NYU7KJ3OHP6LYV4P6SNEC7N)
- setup tx: [`19d16650c1f14590eb96a28fa67c40c749527e9a80c2e5e0b4b4551380c1603e`](https://stellar.expert/explorer/testnet/tx/19d16650c1f14590eb96a28fa67c40c749527e9a80c2e5e0b4b4551380c1603e)
- setup tx: [`8a2201ca80a436eaa5ab554b7cf7bbb7d3a8def29b905e794787353e5f099ca7`](https://stellar.expert/explorer/testnet/tx/8a2201ca80a436eaa5ab554b7cf7bbb7d3a8def29b905e794787353e5f099ca7)
- setup tx: [`cc1aefb81f78a601d9944ce3f1c0657d29a98f2696f186a30a25130c9b9c1339`](https://stellar.expert/explorer/testnet/tx/cc1aefb81f78a601d9944ce3f1c0657d29a98f2696f186a30a25130c9b9c1339)
- no control applied: the target held no tokens at any tested point, so there was nothing to claw back
- alice supplies: ok tx [`9ba362a6bf8979f2a7c2f157dd14e4abc617ac89dcf717e145a845a11f3f9633`](https://stellar.expert/explorer/testnet/tx/9ba362a6bf8979f2a7c2f157dd14e4abc617ac89dcf717e145a845a11f3f9633)
- bob supplies: ok tx [`db477872f5309ea8526698c5722f8eca7f94e2ac309369b6fbff13d336e2934f`](https://stellar.expert/explorer/testnet/tx/db477872f5309ea8526698c5722f8eca7f94e2ac309369b6fbff13d336e2934f)
- alice withdraws: ok tx [`e0c62fc6cbeae2791a7a2d687aebfd93c3ce047d53fb8033c66e60de2739d16b`](https://stellar.expert/explorer/testnet/tx/e0c62fc6cbeae2791a7a2d687aebfd93c3ce047d53fb8033c66e60de2739d16b)
- bob withdraws: ok tx [`c94ebfaf1b1bdddb9df5ff66faff53b6c67887730d5d0ad414b4be5958b628c7`](https://stellar.expert/explorer/testnet/tx/c94ebfaf1b1bdddb9df5ff66faff53b6c67887730d5d0ad414b4be5958b628c7)
- final balances: admin 0, alice 100, bob 100, contract 0

### freeze alice

- issuer: [`GBHPOOYTP3IHOO2TSEGUT2QC5NQNOZW53JB7IRFM2QHYXFNX5ZGZOIXN`](https://stellar.expert/explorer/testnet/account/GBHPOOYTP3IHOO2TSEGUT2QC5NQNOZW53JB7IRFM2QHYXFNX5ZGZOIXN)
- asset contract: [`CAHV5R3ZU4FGTWD5NIZXSFBMU7RJFA7SXPGPORNPLKEV2CD7QWQ667XO`](https://stellar.expert/explorer/testnet/contract/CAHV5R3ZU4FGTWD5NIZXSFBMU7RJFA7SXPGPORNPLKEV2CD7QWQ667XO)
- contract under test: [`CCTN6YTGLJRVE5ZQKL42NEZFSXGXN5U5IPHVMBVPLJVNNWQWI3UYKKPJ`](https://stellar.expert/explorer/testnet/contract/CCTN6YTGLJRVE5ZQKL42NEZFSXGXN5U5IPHVMBVPLJVNNWQWI3UYKKPJ)
- party admin: [`GDX4WYD5G623C5ZBP3V6KGFLA7DXWVVX5J5AE3L76DLXN2HQK4COVA7N`](https://stellar.expert/explorer/testnet/account/GDX4WYD5G623C5ZBP3V6KGFLA7DXWVVX5J5AE3L76DLXN2HQK4COVA7N)
- party alice: [`GBHFXZNDP272ZG64P3L4UCZLQCYOQDPMQXULLOYKORW4ODWFLZIYNH24`](https://stellar.expert/explorer/testnet/account/GBHFXZNDP272ZG64P3L4UCZLQCYOQDPMQXULLOYKORW4ODWFLZIYNH24)
- party bob: [`GCMZBZQYYM6UULAL6I6Z5ESD357DG2W4CRYKSMRJVPITFM3UUX4BW3JC`](https://stellar.expert/explorer/testnet/account/GCMZBZQYYM6UULAL6I6Z5ESD357DG2W4CRYKSMRJVPITFM3UUX4BW3JC)
- setup tx: [`e1d3a8f8b55c52540524dc854bab1769c40b4be175c2e8a37429af21aad92a38`](https://stellar.expert/explorer/testnet/tx/e1d3a8f8b55c52540524dc854bab1769c40b4be175c2e8a37429af21aad92a38)
- setup tx: [`017cc802cc2098e2bce8cbb68846365310972ec59f50aea6f79da77fbbd6d6ba`](https://stellar.expert/explorer/testnet/tx/017cc802cc2098e2bce8cbb68846365310972ec59f50aea6f79da77fbbd6d6ba)
- setup tx: [`9ce3cf4ec865537cae1fb924fb628e02acc670e8151a37f2935b09f331b03820`](https://stellar.expert/explorer/testnet/tx/9ce3cf4ec865537cae1fb924fb628e02acc670e8151a37f2935b09f331b03820)
- control tx: [`829c4a0c616a82ca78385f27908389acd0b8d54082f1bd4ae80ba8130e48ae6b`](https://stellar.expert/explorer/testnet/tx/829c4a0c616a82ca78385f27908389acd0b8d54082f1bd4ae80ba8130e48ae6b)
- every point: before alice supplies: CONTAINED; before bob supplies: CONTAINED; before alice withdraws: CONTAINED; before bob withdraws: NO_EFFECT
- alice supplies: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- bob supplies: ok tx [`5f20afa7e5fa4b61e482b7b47b71e6d9bd4e26ae9ca8e3ca0e4afdaf76c1408e`](https://stellar.expert/explorer/testnet/tx/5f20afa7e5fa4b61e482b7b47b71e6d9bd4e26ae9ca8e3ca0e4afdaf76c1408e)
- alice withdraws: FAILED, contract under test InvalidBTokenBurnAmount (#1217) (failed in simulation, no transaction)
- bob withdraws: ok tx [`fa27980365aa561c14db728f9cb371d8d71a818fcd78999f07333793a35241c1`](https://stellar.expert/explorer/testnet/tx/fa27980365aa561c14db728f9cb371d8d71a818fcd78999f07333793a35241c1)
- final balances: admin 0, alice 100, bob 100, contract 0

### clawback alice

- issuer: [`GDKBDIVKGES3SBWAXLBXOK7HSZVKVBFHCFBFCDDTKQQNYNW2MRU5P4QX`](https://stellar.expert/explorer/testnet/account/GDKBDIVKGES3SBWAXLBXOK7HSZVKVBFHCFBFCDDTKQQNYNW2MRU5P4QX)
- asset contract: [`CACRKD2XOKFENTQXGYXW2TCSTNK3OIXHQWQZ6MB6S2UTYZ65YJZWRTGY`](https://stellar.expert/explorer/testnet/contract/CACRKD2XOKFENTQXGYXW2TCSTNK3OIXHQWQZ6MB6S2UTYZ65YJZWRTGY)
- contract under test: [`CCFG6EWOXHWGLGJ7QGYAIAQMQ7VPDKMOSVZNIFLIKAF5NT7LSYI2MXFR`](https://stellar.expert/explorer/testnet/contract/CCFG6EWOXHWGLGJ7QGYAIAQMQ7VPDKMOSVZNIFLIKAF5NT7LSYI2MXFR)
- party admin: [`GA3NB4U4SOQTAWBJ47WS2VCXCTTJVPDYQDW5XLHTLG4RK6VJ2F3KMYSJ`](https://stellar.expert/explorer/testnet/account/GA3NB4U4SOQTAWBJ47WS2VCXCTTJVPDYQDW5XLHTLG4RK6VJ2F3KMYSJ)
- party alice: [`GDTDPGKQ3XXNQ3UUT34AWXZJKFRJ333V53AGETGXMZY3NKSU4V44LI5I`](https://stellar.expert/explorer/testnet/account/GDTDPGKQ3XXNQ3UUT34AWXZJKFRJ333V53AGETGXMZY3NKSU4V44LI5I)
- party bob: [`GD7Z7ZMVUKLJQFN7YW2NVT5KP5OZPKZJTONREVIUBJ65PWY43GJOHNVK`](https://stellar.expert/explorer/testnet/account/GD7Z7ZMVUKLJQFN7YW2NVT5KP5OZPKZJTONREVIUBJ65PWY43GJOHNVK)
- setup tx: [`a83459c4a524556b5446d39856587976c7579e6fd12911581474cbd8eddc8821`](https://stellar.expert/explorer/testnet/tx/a83459c4a524556b5446d39856587976c7579e6fd12911581474cbd8eddc8821)
- setup tx: [`58642401aecc1117677fdde8973f0a34767835cc29336a6429480112d28043bd`](https://stellar.expert/explorer/testnet/tx/58642401aecc1117677fdde8973f0a34767835cc29336a6429480112d28043bd)
- setup tx: [`4aefac75f4b6a4333974df916b17082085e624aeccac5cdf2f0f08449d29e010`](https://stellar.expert/explorer/testnet/tx/4aefac75f4b6a4333974df916b17082085e624aeccac5cdf2f0f08449d29e010)
- control tx: [`5ed33df5645466a9c0af809934cfae8a2418f0ed5b9d2d81bd6942064cd5424b`](https://stellar.expert/explorer/testnet/tx/5ed33df5645466a9c0af809934cfae8a2418f0ed5b9d2d81bd6942064cd5424b)
- every point: before alice supplies: CONTAINED; before bob supplies: CONTAINED; before alice withdraws: CONTAINED; before bob withdraws: CONTAINED
- alice supplies: FAILED, asset contract BalanceError (#10) (failed in simulation, no transaction)
- bob supplies: ok tx [`b42d22d0bcdf04dbfb7778344d47c8cd3154acd1eefee110a9ed6129178b6d55`](https://stellar.expert/explorer/testnet/tx/b42d22d0bcdf04dbfb7778344d47c8cd3154acd1eefee110a9ed6129178b6d55)
- alice withdraws: FAILED, contract under test InvalidBTokenBurnAmount (#1217) (failed in simulation, no transaction)
- bob withdraws: ok tx [`9990f4aee4dcc75fb786a706cc3b0d572f8d6999627576bf512a47fb2f770895`](https://stellar.expert/explorer/testnet/tx/9990f4aee4dcc75fb786a706cc3b0d572f8d6999627576bf512a47fb2f770895)
- final balances: admin 0, alice 0, bob 100, contract 0

### freeze bob

- issuer: [`GA5JQ3O5JDEMTUN2CQU67QHH7NBCKGGIK2OSSSTGDMKAKPXJG4ELTUZZ`](https://stellar.expert/explorer/testnet/account/GA5JQ3O5JDEMTUN2CQU67QHH7NBCKGGIK2OSSSTGDMKAKPXJG4ELTUZZ)
- asset contract: [`CCOGDAKPSDVNLNVJWSCBNV4SQEDFE3UQTZTWZ72JGCA2RRRNBUDNAUTH`](https://stellar.expert/explorer/testnet/contract/CCOGDAKPSDVNLNVJWSCBNV4SQEDFE3UQTZTWZ72JGCA2RRRNBUDNAUTH)
- contract under test: [`CBEMW6AASGQCFBOU2JC42CD5TJUMH3D6VDGR3Y6GSA4MGO66VMCEYQYM`](https://stellar.expert/explorer/testnet/contract/CBEMW6AASGQCFBOU2JC42CD5TJUMH3D6VDGR3Y6GSA4MGO66VMCEYQYM)
- party admin: [`GCBUOH7K23MHJTJTFO3GW6CXH44MCWC2N3C7K2SLQVJCCIJRKEWX6BHV`](https://stellar.expert/explorer/testnet/account/GCBUOH7K23MHJTJTFO3GW6CXH44MCWC2N3C7K2SLQVJCCIJRKEWX6BHV)
- party alice: [`GDZRS2UPZQ6EBZ7DE6NTNKFY5EH5TRMONVP34VZCEBMBKRSWAUTM6WMM`](https://stellar.expert/explorer/testnet/account/GDZRS2UPZQ6EBZ7DE6NTNKFY5EH5TRMONVP34VZCEBMBKRSWAUTM6WMM)
- party bob: [`GDEJRPNUBWSYUUF4IUQF5AHUS26ESPQPYYEBS3O7SGSOEUEAE5WIM3MV`](https://stellar.expert/explorer/testnet/account/GDEJRPNUBWSYUUF4IUQF5AHUS26ESPQPYYEBS3O7SGSOEUEAE5WIM3MV)
- setup tx: [`30b4dc8053dafd8005bd8039eda6d7de7be6f06eff80a5aa50387d785f37b748`](https://stellar.expert/explorer/testnet/tx/30b4dc8053dafd8005bd8039eda6d7de7be6f06eff80a5aa50387d785f37b748)
- setup tx: [`e4165eb051b40c22c133861653cf5e24b3db1e903d649456c70bca35a13fd92c`](https://stellar.expert/explorer/testnet/tx/e4165eb051b40c22c133861653cf5e24b3db1e903d649456c70bca35a13fd92c)
- setup tx: [`235cf9e1596c0bcc50315d1571ed983e0bcf1f04d33fff19aea8cb3459deeb4a`](https://stellar.expert/explorer/testnet/tx/235cf9e1596c0bcc50315d1571ed983e0bcf1f04d33fff19aea8cb3459deeb4a)
- control tx: [`7a9ea7201ed14cf6a597b821833c5aee278ab1ab478be6d125c58ef5f362d0ec`](https://stellar.expert/explorer/testnet/tx/7a9ea7201ed14cf6a597b821833c5aee278ab1ab478be6d125c58ef5f362d0ec)
- every point: before alice supplies: CONTAINED; before bob supplies: CONTAINED; before alice withdraws: CONTAINED; before bob withdraws: CONTAINED
- alice supplies: ok tx [`0cd87e781a042f3cd1f6bd524426895a8227dd6c8157b73f86d6234bc43592b9`](https://stellar.expert/explorer/testnet/tx/0cd87e781a042f3cd1f6bd524426895a8227dd6c8157b73f86d6234bc43592b9)
- bob supplies: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- alice withdraws: ok tx [`38f6fde285599963e6af92763f48c838fc24111754e4e32df8616e435f429ffd`](https://stellar.expert/explorer/testnet/tx/38f6fde285599963e6af92763f48c838fc24111754e4e32df8616e435f429ffd)
- bob withdraws: FAILED, contract under test InvalidBTokenBurnAmount (#1217) (failed in simulation, no transaction)
- final balances: admin 0, alice 100, bob 100, contract 0

### clawback bob

- issuer: [`GCEPQM5LUJ4I37YSWROPRS3EKUIDVOOBSLQKAO67AMH32GOW7PD4QV4F`](https://stellar.expert/explorer/testnet/account/GCEPQM5LUJ4I37YSWROPRS3EKUIDVOOBSLQKAO67AMH32GOW7PD4QV4F)
- asset contract: [`CDG7SVYBMD4DU4Y5MO34QEDEBSXZDXF7FDRX3TMOUBWPPWZ5AFOX4A6F`](https://stellar.expert/explorer/testnet/contract/CDG7SVYBMD4DU4Y5MO34QEDEBSXZDXF7FDRX3TMOUBWPPWZ5AFOX4A6F)
- contract under test: [`CC3IPB3OKOCD5EN7LMTRUZTPBPGYXDLFBQIJGTC5QTMJQRXJK2LSMSHC`](https://stellar.expert/explorer/testnet/contract/CC3IPB3OKOCD5EN7LMTRUZTPBPGYXDLFBQIJGTC5QTMJQRXJK2LSMSHC)
- party admin: [`GD3RU4WXHTWTJFLNGF3EP3THCQTNX4CLYARCYIZ3EB2FNHN6EKHRAYLJ`](https://stellar.expert/explorer/testnet/account/GD3RU4WXHTWTJFLNGF3EP3THCQTNX4CLYARCYIZ3EB2FNHN6EKHRAYLJ)
- party alice: [`GBE5LMIA4RSKI4NF2ZMTBO7SFFI4FGRCTLPVDZ35AY5W4DKSXU4ZG2UY`](https://stellar.expert/explorer/testnet/account/GBE5LMIA4RSKI4NF2ZMTBO7SFFI4FGRCTLPVDZ35AY5W4DKSXU4ZG2UY)
- party bob: [`GAZ6L34JYMTZQ5TWSVTCI7W3EXJY2IN7ZZ7MYYA2ZOURT765EUAUXAHV`](https://stellar.expert/explorer/testnet/account/GAZ6L34JYMTZQ5TWSVTCI7W3EXJY2IN7ZZ7MYYA2ZOURT765EUAUXAHV)
- setup tx: [`2606278eeaf2b1635a82923c50283d7d9954dd550dd2ddff3d39d760e5a59add`](https://stellar.expert/explorer/testnet/tx/2606278eeaf2b1635a82923c50283d7d9954dd550dd2ddff3d39d760e5a59add)
- setup tx: [`bed57a592263003acaf29c6c80e876abba537b0d76ac5ec8dcafdde026b43e38`](https://stellar.expert/explorer/testnet/tx/bed57a592263003acaf29c6c80e876abba537b0d76ac5ec8dcafdde026b43e38)
- setup tx: [`80d6cf368e709c6095f197c981f866ed5d259be03e9f4d80be13f86d231406f2`](https://stellar.expert/explorer/testnet/tx/80d6cf368e709c6095f197c981f866ed5d259be03e9f4d80be13f86d231406f2)
- control tx: [`2b715d265efb583e994ef3bc3f6814b1ad00e09b2cc9653337fb100b8cc4f16f`](https://stellar.expert/explorer/testnet/tx/2b715d265efb583e994ef3bc3f6814b1ad00e09b2cc9653337fb100b8cc4f16f)
- every point: before alice supplies: CONTAINED; before bob supplies: CONTAINED; before alice withdraws: CONTAINED; before bob withdraws: CONTAINED
- alice supplies: ok tx [`4ede858bbb58204fcb483e6af6798d7c87dc2afd9eea34852dcbe27babd1525c`](https://stellar.expert/explorer/testnet/tx/4ede858bbb58204fcb483e6af6798d7c87dc2afd9eea34852dcbe27babd1525c)
- bob supplies: FAILED, asset contract BalanceError (#10) (failed in simulation, no transaction)
- alice withdraws: ok tx [`ab8c5f99791cffec7374b9eafcdc1f4fa34133d6b2b96716f2dcfb9c7975f00d`](https://stellar.expert/explorer/testnet/tx/ab8c5f99791cffec7374b9eafcdc1f4fa34133d6b2b96716f2dcfb9c7975f00d)
- bob withdraws: FAILED, contract under test InvalidBTokenBurnAmount (#1217) (failed in simulation, no transaction)
- final balances: admin 0, alice 100, bob 0, contract 0

