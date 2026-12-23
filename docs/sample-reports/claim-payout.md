# FreezeDrill: claim-payout

Network: testnet. Each control was tried before: `alice claims`, `bob claims`, `carol claims`.
Each row and run shows the worst of those points.

**PASS: no avoidable harm beyond the target in the 8 of 10 cells exercised**  
**2 INHERENT, others DO lose out, but the asset contract refused the target's own money and contract code cannot override that: freeze contract, clawback contract**  
**2 NOT_EXERCISED, so not covered by this result: clawback payer, clawback carol**  

| Target | Control | Verdict | Before step | Harmed | Stuck | Failed steps |
| --- | --- | --- | --- | --- | --- | --- |
| contract | freeze | INHERENT | alice claims | alice, bob, carol | 100 | alice claims: asset contract BalanceDeauthorizedError (#11): balance is deauthorized; bob claims: asset contract BalanceDeauthorizedError (#11): balance is deauthorized; carol claims: asset contract BalanceDeauthorizedError (#11): balance is deauthorized |
| contract | clawback | INHERENT | alice claims | alice, bob, carol | 0 | alice claims: asset contract BalanceError (#10); bob claims: asset contract BalanceError (#10); carol claims: asset contract BalanceError (#10) |
| payer | freeze | NO_EFFECT | alice claims | - | 0 | - |
| payer | clawback | NOT_EXERCISED | - | - | 0 | - |
| alice | freeze | CONTAINED | alice claims | - | 0 | alice claims: asset contract BalanceDeauthorizedError (#11): balance is deauthorized |
| alice | clawback | CONTAINED | bob claims | - | 0 | - |
| bob | freeze | CONTAINED | alice claims | - | 0 | bob claims: asset contract BalanceDeauthorizedError (#11): balance is deauthorized |
| bob | clawback | CONTAINED | carol claims | - | 0 | - |
| carol | freeze | CONTAINED | alice claims | - | 0 | carol claims: asset contract BalanceDeauthorizedError (#11): balance is deauthorized |
| carol | clawback | NOT_EXERCISED | - | - | 0 | - |

## Runs

### baseline

- issuer: [`GDO3PUH2UC4HKVQF4YIUKAIJS6XSTRBTFVSRTDZQBHZEIOHAZSZ3IPH4`](https://stellar.expert/explorer/testnet/account/GDO3PUH2UC4HKVQF4YIUKAIJS6XSTRBTFVSRTDZQBHZEIOHAZSZ3IPH4)
- asset contract: [`CDTMCHIRGOTPCWGDVLSY36AN3DSCR7II4OLFGC43GPN64U7MF3TXUTAM`](https://stellar.expert/explorer/testnet/contract/CDTMCHIRGOTPCWGDVLSY36AN3DSCR7II4OLFGC43GPN64U7MF3TXUTAM)
- contract under test: [`CAC2U7ACID77QGDTGWH36BB5F3GBGLSMVGQW3Z2OVCRA5QIIVKFI6EFY`](https://stellar.expert/explorer/testnet/contract/CAC2U7ACID77QGDTGWH36BB5F3GBGLSMVGQW3Z2OVCRA5QIIVKFI6EFY)
- party payer: [`GBDMO3DEKHDIFL7SEW4E35V4IVW56VSK2EGZTTV6MCZ3Z2QUHCIJL5CB`](https://stellar.expert/explorer/testnet/account/GBDMO3DEKHDIFL7SEW4E35V4IVW56VSK2EGZTTV6MCZ3Z2QUHCIJL5CB)
- party alice: [`GDPUEF2Q6S6NYPCJGXDRFPLI4OEAX6SSBY4MJAJ6HH7BQ3LTDMLJKCUH`](https://stellar.expert/explorer/testnet/account/GDPUEF2Q6S6NYPCJGXDRFPLI4OEAX6SSBY4MJAJ6HH7BQ3LTDMLJKCUH)
- party bob: [`GD5J6HLXUV4EAUOXNPWU3DZB5OKL2KQKDBXLDKT6DLNXGXGBU5CUVZ2Y`](https://stellar.expert/explorer/testnet/account/GD5J6HLXUV4EAUOXNPWU3DZB5OKL2KQKDBXLDKT6DLNXGXGBU5CUVZ2Y)
- party carol: [`GA6BH7NOGUM2I37F32AQ6HWPCH4FDB6KJQJ7ZJRXRNTK4SQBBNJFHCKP`](https://stellar.expert/explorer/testnet/account/GA6BH7NOGUM2I37F32AQ6HWPCH4FDB6KJQJ7ZJRXRNTK4SQBBNJFHCKP)
- setup tx: [`6dba37851543dfdb7f69b54d51f6033208954100710c2bd7e9bc863a4498a4a6`](https://stellar.expert/explorer/testnet/tx/6dba37851543dfdb7f69b54d51f6033208954100710c2bd7e9bc863a4498a4a6)
- alice claims: ok tx [`793509f7cd68db6ed90b4e0be5deec369dd6df9b7e8549acde18e89f65c381ed`](https://stellar.expert/explorer/testnet/tx/793509f7cd68db6ed90b4e0be5deec369dd6df9b7e8549acde18e89f65c381ed)
- bob claims: ok tx [`d8170b90d3024e8b5e9e2085737a11ece42bd53596810d896646bf286d8fdc0d`](https://stellar.expert/explorer/testnet/tx/d8170b90d3024e8b5e9e2085737a11ece42bd53596810d896646bf286d8fdc0d)
- carol claims: ok tx [`170b4a41950907030940ea2cc484f8682e47f57e114cb5a881d87c4d98db1a3e`](https://stellar.expert/explorer/testnet/tx/170b4a41950907030940ea2cc484f8682e47f57e114cb5a881d87c4d98db1a3e)
- final balances: payer 0, alice 50, bob 30, carol 20, contract 0

### freeze contract

- issuer: [`GCW6XP53GBPJCMQOOXED3PM7N32X5FBSIYCTBNL2USRDMNOCSE5E4LBC`](https://stellar.expert/explorer/testnet/account/GCW6XP53GBPJCMQOOXED3PM7N32X5FBSIYCTBNL2USRDMNOCSE5E4LBC)
- asset contract: [`CAMLRKL7AIP3374RM4545BQROYQVHA3RRZIRR5NZQL6GLSEEQUDCOKI6`](https://stellar.expert/explorer/testnet/contract/CAMLRKL7AIP3374RM4545BQROYQVHA3RRZIRR5NZQL6GLSEEQUDCOKI6)
- contract under test: [`CBMUT5EZVKW233RX55QGQBQPWT5CHJCGGXFJ3KYBVYIF57QHQPHGLWGW`](https://stellar.expert/explorer/testnet/contract/CBMUT5EZVKW233RX55QGQBQPWT5CHJCGGXFJ3KYBVYIF57QHQPHGLWGW)
- party payer: [`GAOHDVVJGWWSAFRZUKKZ2UWLDHEYPGHIW57MKRC6HZVMZMM24S77UYUX`](https://stellar.expert/explorer/testnet/account/GAOHDVVJGWWSAFRZUKKZ2UWLDHEYPGHIW57MKRC6HZVMZMM24S77UYUX)
- party alice: [`GC23ZJFBTERZXITU2N65OORU3VRNDV6J7QKZABJRA6ZPQWCDRFHPOR6R`](https://stellar.expert/explorer/testnet/account/GC23ZJFBTERZXITU2N65OORU3VRNDV6J7QKZABJRA6ZPQWCDRFHPOR6R)
- party bob: [`GB4SZPVSOWWOBS2K7ZEGEHHYGIX4K4ZQDDFAJUZ66GIXHFRH6H6PJ6NI`](https://stellar.expert/explorer/testnet/account/GB4SZPVSOWWOBS2K7ZEGEHHYGIX4K4ZQDDFAJUZ66GIXHFRH6H6PJ6NI)
- party carol: [`GAX4U2OTRVXB32PQ3F2ZCFT2IE2WYNVK7NG3SEUASI7KTJXY5EY46NUS`](https://stellar.expert/explorer/testnet/account/GAX4U2OTRVXB32PQ3F2ZCFT2IE2WYNVK7NG3SEUASI7KTJXY5EY46NUS)
- setup tx: [`c8bf24a8fe54ae4bd8a6f99b84c24816e43f6d119492d2b44f2dd62baba7560b`](https://stellar.expert/explorer/testnet/tx/c8bf24a8fe54ae4bd8a6f99b84c24816e43f6d119492d2b44f2dd62baba7560b)
- control tx: [`f4cd43d8da99166dc78859c20e5407ef3afc59d5ba31df6ff37313cbf306a99d`](https://stellar.expert/explorer/testnet/tx/f4cd43d8da99166dc78859c20e5407ef3afc59d5ba31df6ff37313cbf306a99d)
- every point: before alice claims: INHERENT; before bob claims: INHERENT; before carol claims: INHERENT
- alice claims: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- bob claims: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- carol claims: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- final balances: payer 0, alice 0, bob 0, carol 0, contract 100

### clawback contract

- issuer: [`GBWRPZ6QFZCGNT6DXQE4C36DUPK4P4OZPAHK5Z6PPD5HYIL74M3QWATY`](https://stellar.expert/explorer/testnet/account/GBWRPZ6QFZCGNT6DXQE4C36DUPK4P4OZPAHK5Z6PPD5HYIL74M3QWATY)
- asset contract: [`CAYL4VWIOGSSEDC3ZM77M5Q24J7E4AMHXEXQK4WO4ROR27ORLHAJB77X`](https://stellar.expert/explorer/testnet/contract/CAYL4VWIOGSSEDC3ZM77M5Q24J7E4AMHXEXQK4WO4ROR27ORLHAJB77X)
- contract under test: [`CBICVBO2X5ZULMEYC3SWD2CXFALWWBBNQU5XIDJ5WA3ZUWOCWH6IRD7U`](https://stellar.expert/explorer/testnet/contract/CBICVBO2X5ZULMEYC3SWD2CXFALWWBBNQU5XIDJ5WA3ZUWOCWH6IRD7U)
- party payer: [`GBPMNQANLZTW4M7ZZSEKELLVH22XV7SSAZFL76O5XLFVVBFOZWC3EUWG`](https://stellar.expert/explorer/testnet/account/GBPMNQANLZTW4M7ZZSEKELLVH22XV7SSAZFL76O5XLFVVBFOZWC3EUWG)
- party alice: [`GC5SGPM7XEADUWWOIHTSCJV75ZA4NR5SDAD75ECUAIPC3DK3F24TDPTA`](https://stellar.expert/explorer/testnet/account/GC5SGPM7XEADUWWOIHTSCJV75ZA4NR5SDAD75ECUAIPC3DK3F24TDPTA)
- party bob: [`GCL45R57CUUHS7HDJHBUNHQYQXS4H2ORDCWRWEUCUZ4VXKC42RSRSL7T`](https://stellar.expert/explorer/testnet/account/GCL45R57CUUHS7HDJHBUNHQYQXS4H2ORDCWRWEUCUZ4VXKC42RSRSL7T)
- party carol: [`GDFDMMJKIR2HK6DU5Q5IKC2XBQEPUMDZUXAZZJ3ODAPAO7AHISTF465Y`](https://stellar.expert/explorer/testnet/account/GDFDMMJKIR2HK6DU5Q5IKC2XBQEPUMDZUXAZZJ3ODAPAO7AHISTF465Y)
- setup tx: [`7c9bae85f6cbd42a3007a8d5bfc600e4200f064f784c059bbc3faf688a217d4f`](https://stellar.expert/explorer/testnet/tx/7c9bae85f6cbd42a3007a8d5bfc600e4200f064f784c059bbc3faf688a217d4f)
- control tx: [`08c6cf71e753ecffc34aa6ec3191ecd75b4729a82950e6c866de6e9888ecc42e`](https://stellar.expert/explorer/testnet/tx/08c6cf71e753ecffc34aa6ec3191ecd75b4729a82950e6c866de6e9888ecc42e)
- every point: before alice claims: INHERENT; before bob claims: INHERENT; before carol claims: INHERENT
- alice claims: FAILED, asset contract BalanceError (#10) (failed in simulation, no transaction)
- bob claims: FAILED, asset contract BalanceError (#10) (failed in simulation, no transaction)
- carol claims: FAILED, asset contract BalanceError (#10) (failed in simulation, no transaction)
- final balances: payer 0, alice 0, bob 0, carol 0, contract 0

### freeze payer

- issuer: [`GB76YL3NUU25UDXYNZ6K5N3S2KVZNKHFY4MOSJCPZ66NMN2QSYJ44QAS`](https://stellar.expert/explorer/testnet/account/GB76YL3NUU25UDXYNZ6K5N3S2KVZNKHFY4MOSJCPZ66NMN2QSYJ44QAS)
- asset contract: [`CBK5F3BORA4J5DBBSJPLNUUFFX3HAU2W44V6ZSPOCCLNQ7ZI3M43ACZX`](https://stellar.expert/explorer/testnet/contract/CBK5F3BORA4J5DBBSJPLNUUFFX3HAU2W44V6ZSPOCCLNQ7ZI3M43ACZX)
- contract under test: [`CDDR2R5K32ZFXUVOC2NWA42YHIPMMIYAIXTQJIN253B5C7H4VABTS7LQ`](https://stellar.expert/explorer/testnet/contract/CDDR2R5K32ZFXUVOC2NWA42YHIPMMIYAIXTQJIN253B5C7H4VABTS7LQ)
- party payer: [`GC4LK3BEUFKVDEFNVVCIMUHNT7XQUD2Z5LXLH256U3ZYZLBEJPCQUADF`](https://stellar.expert/explorer/testnet/account/GC4LK3BEUFKVDEFNVVCIMUHNT7XQUD2Z5LXLH256U3ZYZLBEJPCQUADF)
- party alice: [`GBKX3QQQJS3LIGW6CUWZI3MQBVMYGNNU5LMEF7AELFHIGJIHGXNWZ4H6`](https://stellar.expert/explorer/testnet/account/GBKX3QQQJS3LIGW6CUWZI3MQBVMYGNNU5LMEF7AELFHIGJIHGXNWZ4H6)
- party bob: [`GAQ7FK7AC57WWZKCHRYYFHRYUSDKRAKRX6P55EK4CCBPCVNQV3NTNBEF`](https://stellar.expert/explorer/testnet/account/GAQ7FK7AC57WWZKCHRYYFHRYUSDKRAKRX6P55EK4CCBPCVNQV3NTNBEF)
- party carol: [`GBXATGZNHOKND64CWIC3G7XK62UTAVIINSKDGVBLGBWGN6F6SRIBI64L`](https://stellar.expert/explorer/testnet/account/GBXATGZNHOKND64CWIC3G7XK62UTAVIINSKDGVBLGBWGN6F6SRIBI64L)
- setup tx: [`c6df3fdf3a8a7ee4b3cdbc66887fe6fa73c33826561bf3b84770f698004d9b87`](https://stellar.expert/explorer/testnet/tx/c6df3fdf3a8a7ee4b3cdbc66887fe6fa73c33826561bf3b84770f698004d9b87)
- control tx: [`789a782f789e7fbc2a01c65cd0bc4051268d198115dac5435586c81f778a0112`](https://stellar.expert/explorer/testnet/tx/789a782f789e7fbc2a01c65cd0bc4051268d198115dac5435586c81f778a0112)
- every point: before alice claims: NO_EFFECT; before bob claims: NO_EFFECT; before carol claims: NO_EFFECT
- alice claims: ok tx [`ddf3e85262de53dbb848386670a89b1387da10ee47e5f364f820ae3fadd6f1b3`](https://stellar.expert/explorer/testnet/tx/ddf3e85262de53dbb848386670a89b1387da10ee47e5f364f820ae3fadd6f1b3)
- bob claims: ok tx [`fbab2297aeb0669329b5bb365a41b93208a9ccab433c3766bd94c8ce2a3dd472`](https://stellar.expert/explorer/testnet/tx/fbab2297aeb0669329b5bb365a41b93208a9ccab433c3766bd94c8ce2a3dd472)
- carol claims: ok tx [`1505288c58ae0475166a9d8ae27ae21c47487ba7475524acb95c20a7d191d9de`](https://stellar.expert/explorer/testnet/tx/1505288c58ae0475166a9d8ae27ae21c47487ba7475524acb95c20a7d191d9de)
- final balances: payer 0, alice 50, bob 30, carol 20, contract 0

### clawback payer

- issuer: [`GCWRYEKQCX32ZYNXRWUMUCGHH6CYTRBKDVOTG4TOLBJM5N2DOXHRXD2F`](https://stellar.expert/explorer/testnet/account/GCWRYEKQCX32ZYNXRWUMUCGHH6CYTRBKDVOTG4TOLBJM5N2DOXHRXD2F)
- asset contract: [`CBLQMR7AEIDSNAHJX2VU6GVIA3K6U3HAFDRACD6EBD3BVO7JA7JSE63Q`](https://stellar.expert/explorer/testnet/contract/CBLQMR7AEIDSNAHJX2VU6GVIA3K6U3HAFDRACD6EBD3BVO7JA7JSE63Q)
- contract under test: [`CDENLBSTR25AMCI7IK5MC3I3YBPKEODPN4WAQW5CL5LQNUWPKZAEQHRE`](https://stellar.expert/explorer/testnet/contract/CDENLBSTR25AMCI7IK5MC3I3YBPKEODPN4WAQW5CL5LQNUWPKZAEQHRE)
- party payer: [`GD43YM7VLM6L5TF763LXDVPV4TN54AY4PMNZHPZGK475ZMAHYB65T5QY`](https://stellar.expert/explorer/testnet/account/GD43YM7VLM6L5TF763LXDVPV4TN54AY4PMNZHPZGK475ZMAHYB65T5QY)
- party alice: [`GB2FFNTWQISYCFRVUBICZF6PGYML7JXKDXAATWROP3WZPOOCOQILC5HZ`](https://stellar.expert/explorer/testnet/account/GB2FFNTWQISYCFRVUBICZF6PGYML7JXKDXAATWROP3WZPOOCOQILC5HZ)
- party bob: [`GDT2P43BMAFZO775A3QOSXE4KSJCH4KQJNE2P6G52AG3MZ5HPAR24UP6`](https://stellar.expert/explorer/testnet/account/GDT2P43BMAFZO775A3QOSXE4KSJCH4KQJNE2P6G52AG3MZ5HPAR24UP6)
- party carol: [`GDX5RGHM3IODJHMHRZTZNTE4E7EY3SW3K4YJHFTJEQGYG5NFYHYJGJ3T`](https://stellar.expert/explorer/testnet/account/GDX5RGHM3IODJHMHRZTZNTE4E7EY3SW3K4YJHFTJEQGYG5NFYHYJGJ3T)
- setup tx: [`4e3698bf41c34b5682be2408dd0d5792e7b0a2b539f7f8811bd72d5ddb5daa6b`](https://stellar.expert/explorer/testnet/tx/4e3698bf41c34b5682be2408dd0d5792e7b0a2b539f7f8811bd72d5ddb5daa6b)
- no control applied: the target held no tokens at any tested point, so there was nothing to claw back
- alice claims: ok tx [`9bd56e8d887d698b883a5823a7d9e899f932cb5a3125f419e838a8b42b98c6a3`](https://stellar.expert/explorer/testnet/tx/9bd56e8d887d698b883a5823a7d9e899f932cb5a3125f419e838a8b42b98c6a3)
- bob claims: ok tx [`479f76d7eb6e3fd35762b5f098f32c22fe05fb6fdec1657c01bffee03de1ba8e`](https://stellar.expert/explorer/testnet/tx/479f76d7eb6e3fd35762b5f098f32c22fe05fb6fdec1657c01bffee03de1ba8e)
- carol claims: ok tx [`c35ac02a849c87a54d6df237e292146f27ac41be23e3147a5a8e5c3088441b60`](https://stellar.expert/explorer/testnet/tx/c35ac02a849c87a54d6df237e292146f27ac41be23e3147a5a8e5c3088441b60)
- final balances: payer 0, alice 50, bob 30, carol 20, contract 0

### freeze alice

- issuer: [`GBPXS7RYX5OSDQSJ4HDHUVHPZQSO7Y3OPP4JQ2STGN5NIFNQEVBHTUQ7`](https://stellar.expert/explorer/testnet/account/GBPXS7RYX5OSDQSJ4HDHUVHPZQSO7Y3OPP4JQ2STGN5NIFNQEVBHTUQ7)
- asset contract: [`CAIKEYPE7P5N7NY4XJUOBJQBMSWJMPNX2MDRQRGV55BQMTESZUYNEEWN`](https://stellar.expert/explorer/testnet/contract/CAIKEYPE7P5N7NY4XJUOBJQBMSWJMPNX2MDRQRGV55BQMTESZUYNEEWN)
- contract under test: [`CDZBNLS4J7JTUBROZNLH3SDFQ52BHQRZIKGQBHVSTRZJRC7R2KKO73QT`](https://stellar.expert/explorer/testnet/contract/CDZBNLS4J7JTUBROZNLH3SDFQ52BHQRZIKGQBHVSTRZJRC7R2KKO73QT)
- party payer: [`GCPAEVI34G35LIIXJH6X6VVWPJJRVCMRPFNYMGJVKSXWG4SLADRFIMAK`](https://stellar.expert/explorer/testnet/account/GCPAEVI34G35LIIXJH6X6VVWPJJRVCMRPFNYMGJVKSXWG4SLADRFIMAK)
- party alice: [`GBDTNQ2KB5GYHFIE42MKMPMMRLJY7IXN6C5VWYD3BRADFM5NFHHNHOHG`](https://stellar.expert/explorer/testnet/account/GBDTNQ2KB5GYHFIE42MKMPMMRLJY7IXN6C5VWYD3BRADFM5NFHHNHOHG)
- party bob: [`GASWKCRHNU6JE4LLFRB7PHNY5ARQUX5BYIARWHRSJWFJHSLXWJQSW5ML`](https://stellar.expert/explorer/testnet/account/GASWKCRHNU6JE4LLFRB7PHNY5ARQUX5BYIARWHRSJWFJHSLXWJQSW5ML)
- party carol: [`GBOQ4BRGENH7M5YER6CFOI4FSEHKCBW3JCODWNHKGLP6YUQLWZO2KXXH`](https://stellar.expert/explorer/testnet/account/GBOQ4BRGENH7M5YER6CFOI4FSEHKCBW3JCODWNHKGLP6YUQLWZO2KXXH)
- setup tx: [`ecf70421eb6ed253b4de7b06c24a6c251c17eb2d4011e950d569b33a03fa0072`](https://stellar.expert/explorer/testnet/tx/ecf70421eb6ed253b4de7b06c24a6c251c17eb2d4011e950d569b33a03fa0072)
- control tx: [`59e29bb6272bfa8e2198d05bec2e74ef0954f1a7e0bb35675609734d5aa18c39`](https://stellar.expert/explorer/testnet/tx/59e29bb6272bfa8e2198d05bec2e74ef0954f1a7e0bb35675609734d5aa18c39)
- every point: before alice claims: CONTAINED; before bob claims: NO_EFFECT; before carol claims: NO_EFFECT
- alice claims: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- bob claims: ok tx [`9ad1b484efbcaefd91c6f448133752ad72f13ee13ea6f0101caeb6e800a5a25c`](https://stellar.expert/explorer/testnet/tx/9ad1b484efbcaefd91c6f448133752ad72f13ee13ea6f0101caeb6e800a5a25c)
- carol claims: ok tx [`032647040d83dffdc188ee9a96b6c5a071148a1fb810c65aeaa4bff4b31c7ca2`](https://stellar.expert/explorer/testnet/tx/032647040d83dffdc188ee9a96b6c5a071148a1fb810c65aeaa4bff4b31c7ca2)
- final balances: payer 0, alice 0, bob 30, carol 20, contract 50

### clawback alice

- issuer: [`GDOG362Z2BJFSMJVTFZOV7523REIGAWC37TPSN4EJ2P5I5R65GMU3RIP`](https://stellar.expert/explorer/testnet/account/GDOG362Z2BJFSMJVTFZOV7523REIGAWC37TPSN4EJ2P5I5R65GMU3RIP)
- asset contract: [`CA2QS3E6FWYZKLC3FV3HLAAPTFFT6P22SNTX3KOT5BHIJXRPNTRJ5X2Z`](https://stellar.expert/explorer/testnet/contract/CA2QS3E6FWYZKLC3FV3HLAAPTFFT6P22SNTX3KOT5BHIJXRPNTRJ5X2Z)
- contract under test: [`CCREO64A6GMXYU3V3HQPMVIRYJ63WFRYEF2UA2L45CZ4IBDND3MUEAFB`](https://stellar.expert/explorer/testnet/contract/CCREO64A6GMXYU3V3HQPMVIRYJ63WFRYEF2UA2L45CZ4IBDND3MUEAFB)
- party payer: [`GDLY7G2FDCLTGDWCPPQUDC6ZOGUS6UXFWFDG6GEJOTPL25ZHU7LXBCYY`](https://stellar.expert/explorer/testnet/account/GDLY7G2FDCLTGDWCPPQUDC6ZOGUS6UXFWFDG6GEJOTPL25ZHU7LXBCYY)
- party alice: [`GD3FJ32A33AUQL62EKSGFMKVBSJGKE553NXRVSFD433TBWUUUSTRFRYV`](https://stellar.expert/explorer/testnet/account/GD3FJ32A33AUQL62EKSGFMKVBSJGKE553NXRVSFD433TBWUUUSTRFRYV)
- party bob: [`GDVLB6ZI575WCQ6FK3GCKCNEPRTYW7MHAYKRYIYJPROH63FVPFFOER5Z`](https://stellar.expert/explorer/testnet/account/GDVLB6ZI575WCQ6FK3GCKCNEPRTYW7MHAYKRYIYJPROH63FVPFFOER5Z)
- party carol: [`GDGOJPNFED3UJMM5FLRGH7TJRMIZ6TU3LAA6OHXEE7ST6DV3KOBFVLHE`](https://stellar.expert/explorer/testnet/account/GDGOJPNFED3UJMM5FLRGH7TJRMIZ6TU3LAA6OHXEE7ST6DV3KOBFVLHE)
- setup tx: [`b9fd8d1195717f210c22b8cb0f5efd22b2cfa92ef884da4436961570193ffdca`](https://stellar.expert/explorer/testnet/tx/b9fd8d1195717f210c22b8cb0f5efd22b2cfa92ef884da4436961570193ffdca)
- control tx: [`5c0d48ae27f7d98019acddb46f43e57413095fcf50656f31fa43bde7edce95d1`](https://stellar.expert/explorer/testnet/tx/5c0d48ae27f7d98019acddb46f43e57413095fcf50656f31fa43bde7edce95d1)
- every point: before bob claims: CONTAINED; before carol claims: CONTAINED
- alice claims: ok tx [`e217df81d075eb0bf75b53f804fd9f7d44a35b920db323813fed1f1a6b1a111d`](https://stellar.expert/explorer/testnet/tx/e217df81d075eb0bf75b53f804fd9f7d44a35b920db323813fed1f1a6b1a111d)
- bob claims: ok tx [`e5a496200960215ca0a74e39568887cf8c6567fb2fee46bebe5e6b6e1331d531`](https://stellar.expert/explorer/testnet/tx/e5a496200960215ca0a74e39568887cf8c6567fb2fee46bebe5e6b6e1331d531)
- carol claims: ok tx [`0a7dcfbaba7ec574ce8f584da27389642063d238cf28966ecc9582c1f97ff8af`](https://stellar.expert/explorer/testnet/tx/0a7dcfbaba7ec574ce8f584da27389642063d238cf28966ecc9582c1f97ff8af)
- final balances: payer 0, alice 0, bob 30, carol 20, contract 0

### freeze bob

- issuer: [`GD2A3SC6O5PIW34XKM7F6KTIGAN6EAATYQHVGFOQMTD5J2CIISQOAVUB`](https://stellar.expert/explorer/testnet/account/GD2A3SC6O5PIW34XKM7F6KTIGAN6EAATYQHVGFOQMTD5J2CIISQOAVUB)
- asset contract: [`CCLL2HJ2D6QJ2ZKDGXICCLSLJU4FICQ3Q7OVLKQS4LJ3SNVQOWZXXBPA`](https://stellar.expert/explorer/testnet/contract/CCLL2HJ2D6QJ2ZKDGXICCLSLJU4FICQ3Q7OVLKQS4LJ3SNVQOWZXXBPA)
- contract under test: [`CBKDJ2QOGOVDTGGYAQCSLWMV7AMF3S7WIYIISB3QCL37GI3GKMOGC5XQ`](https://stellar.expert/explorer/testnet/contract/CBKDJ2QOGOVDTGGYAQCSLWMV7AMF3S7WIYIISB3QCL37GI3GKMOGC5XQ)
- party payer: [`GAT2PYUUTLDV4I6CD546NNAB2UMZMJX6EUXP5D2ODZ7RBH3RFPC36S6X`](https://stellar.expert/explorer/testnet/account/GAT2PYUUTLDV4I6CD546NNAB2UMZMJX6EUXP5D2ODZ7RBH3RFPC36S6X)
- party alice: [`GD2LTT2YDLEITM6WB6O2DWQ237RKDAKYYTO7H6NMUQ3K2HRMGN4FA5DO`](https://stellar.expert/explorer/testnet/account/GD2LTT2YDLEITM6WB6O2DWQ237RKDAKYYTO7H6NMUQ3K2HRMGN4FA5DO)
- party bob: [`GBJFGPTVRRQWJBWW24IK3R36Z4IZQTKQWHHOKDOSP7LRDC5SLSON7HT3`](https://stellar.expert/explorer/testnet/account/GBJFGPTVRRQWJBWW24IK3R36Z4IZQTKQWHHOKDOSP7LRDC5SLSON7HT3)
- party carol: [`GBHY5HIRTZ75KND2YMJMENZOPIWIYW7ZN7O573IGTHNEXR5T36GEWAXL`](https://stellar.expert/explorer/testnet/account/GBHY5HIRTZ75KND2YMJMENZOPIWIYW7ZN7O573IGTHNEXR5T36GEWAXL)
- setup tx: [`1dad603c22702bbf00958c96b8138e5923f73f00b9278480379eb7a9d21e70c0`](https://stellar.expert/explorer/testnet/tx/1dad603c22702bbf00958c96b8138e5923f73f00b9278480379eb7a9d21e70c0)
- control tx: [`c3053f553a36bd4c0e46030d21c83ece6eb764c043cb1baa0e752378ae0c05b0`](https://stellar.expert/explorer/testnet/tx/c3053f553a36bd4c0e46030d21c83ece6eb764c043cb1baa0e752378ae0c05b0)
- every point: before alice claims: CONTAINED; before bob claims: CONTAINED; before carol claims: NO_EFFECT
- alice claims: ok tx [`cc503a3b5aa214e645910e983f74071a753bcd7ddf760533216e17cf6b09d181`](https://stellar.expert/explorer/testnet/tx/cc503a3b5aa214e645910e983f74071a753bcd7ddf760533216e17cf6b09d181)
- bob claims: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- carol claims: ok tx [`4a8b9d5daf01713f14eba4dfa94f672f938eab18117635f388eb81753d240a49`](https://stellar.expert/explorer/testnet/tx/4a8b9d5daf01713f14eba4dfa94f672f938eab18117635f388eb81753d240a49)
- final balances: payer 0, alice 50, bob 0, carol 20, contract 30

### clawback bob

- issuer: [`GCBCGV2E6FNXVNGOXZGGIIPAOTL763QQNBMKYLTBPCNUVMNOQRFAIRYQ`](https://stellar.expert/explorer/testnet/account/GCBCGV2E6FNXVNGOXZGGIIPAOTL763QQNBMKYLTBPCNUVMNOQRFAIRYQ)
- asset contract: [`CCI4DQRM4IYXVEHAEZEKVWPTBS7VMESBRJCJ52E7MV6PCPCF5QG5GP6O`](https://stellar.expert/explorer/testnet/contract/CCI4DQRM4IYXVEHAEZEKVWPTBS7VMESBRJCJ52E7MV6PCPCF5QG5GP6O)
- contract under test: [`CCCG3SQHBTVGGIPCHLUCP3OEA6KWKJBCWEAAVOPR3KLJJYIWTAD3237J`](https://stellar.expert/explorer/testnet/contract/CCCG3SQHBTVGGIPCHLUCP3OEA6KWKJBCWEAAVOPR3KLJJYIWTAD3237J)
- party payer: [`GCRWKJAYHE2CDVRBY7QJ3P2HNMIQFCEBPI2FUFHRGKMDM3RDHYP53TJB`](https://stellar.expert/explorer/testnet/account/GCRWKJAYHE2CDVRBY7QJ3P2HNMIQFCEBPI2FUFHRGKMDM3RDHYP53TJB)
- party alice: [`GBP3PTL3W6QYTAFBVCYSM5LPQM62KYJHEOGBC6AXHUJLTYSZSYPL3KUM`](https://stellar.expert/explorer/testnet/account/GBP3PTL3W6QYTAFBVCYSM5LPQM62KYJHEOGBC6AXHUJLTYSZSYPL3KUM)
- party bob: [`GAJ5G4XORHTVUN5WAMQNGEEQUHKCVFP23J7CJ2AZ6EM5K3BRZ3DDOOWP`](https://stellar.expert/explorer/testnet/account/GAJ5G4XORHTVUN5WAMQNGEEQUHKCVFP23J7CJ2AZ6EM5K3BRZ3DDOOWP)
- party carol: [`GDIOV2RFIM7DL5ZM5FM7PCIZREXI6YTVSBS4H3IWKMFFXEWM3UVZKHWI`](https://stellar.expert/explorer/testnet/account/GDIOV2RFIM7DL5ZM5FM7PCIZREXI6YTVSBS4H3IWKMFFXEWM3UVZKHWI)
- setup tx: [`8d020b201822416bdd7810a03ed71aeaa57993623da218b70a41572c3d5e53c1`](https://stellar.expert/explorer/testnet/tx/8d020b201822416bdd7810a03ed71aeaa57993623da218b70a41572c3d5e53c1)
- control tx: [`4ba5535015aa81344d9080746ee3a5dd1b04f8191c8db0aaa523dea9cad5bd88`](https://stellar.expert/explorer/testnet/tx/4ba5535015aa81344d9080746ee3a5dd1b04f8191c8db0aaa523dea9cad5bd88)
- every point: before carol claims: CONTAINED
- alice claims: ok tx [`2643568dfe8e655d7e7321eef7f3287b4fdff96956585854dc61092b1ee4b07e`](https://stellar.expert/explorer/testnet/tx/2643568dfe8e655d7e7321eef7f3287b4fdff96956585854dc61092b1ee4b07e)
- bob claims: ok tx [`28fded79f01ca2d0472998a6f30ed81f6d9ba88506a2615b913c93e4a24fd08e`](https://stellar.expert/explorer/testnet/tx/28fded79f01ca2d0472998a6f30ed81f6d9ba88506a2615b913c93e4a24fd08e)
- carol claims: ok tx [`c7d849376b98bb39102fe6760e69dde7f4c1a6a2da43138e2e078039e9ac9981`](https://stellar.expert/explorer/testnet/tx/c7d849376b98bb39102fe6760e69dde7f4c1a6a2da43138e2e078039e9ac9981)
- final balances: payer 0, alice 50, bob 0, carol 20, contract 0

### freeze carol

- issuer: [`GDTAELR2M5KLFFURWFOU2D6FWQF72OPBXL63L7H6PXPYFJIQ3LXCVGEK`](https://stellar.expert/explorer/testnet/account/GDTAELR2M5KLFFURWFOU2D6FWQF72OPBXL63L7H6PXPYFJIQ3LXCVGEK)
- asset contract: [`CC277QHCQLVE5WMOZBVB4WR7SHD4T22ITCQM4NFO2F7FVWVCOET3AQLD`](https://stellar.expert/explorer/testnet/contract/CC277QHCQLVE5WMOZBVB4WR7SHD4T22ITCQM4NFO2F7FVWVCOET3AQLD)
- contract under test: [`CANYAFKASSZDOJ7SR2JW4DQHDFSHLBVJ7MAPOO743NQZQN75LJQ6YMZK`](https://stellar.expert/explorer/testnet/contract/CANYAFKASSZDOJ7SR2JW4DQHDFSHLBVJ7MAPOO743NQZQN75LJQ6YMZK)
- party payer: [`GDBCPNMV32S2XQSYZIKYUDHVCBFBN6PX5UL4WW2XCHYEXMK7JN6JFGBX`](https://stellar.expert/explorer/testnet/account/GDBCPNMV32S2XQSYZIKYUDHVCBFBN6PX5UL4WW2XCHYEXMK7JN6JFGBX)
- party alice: [`GAVIFRG7LLUOTTABZNTNHOFIIZE23IOJBQ6IMTHHPYRNKRZGTQWSOKZO`](https://stellar.expert/explorer/testnet/account/GAVIFRG7LLUOTTABZNTNHOFIIZE23IOJBQ6IMTHHPYRNKRZGTQWSOKZO)
- party bob: [`GA7XTFSA5BPIYTU3K2S2HIFUYWDJN7OJVIRATFLT65GAQWUOQCHDHD3E`](https://stellar.expert/explorer/testnet/account/GA7XTFSA5BPIYTU3K2S2HIFUYWDJN7OJVIRATFLT65GAQWUOQCHDHD3E)
- party carol: [`GB4C37KSCSSGVP2ZYAN5MEFORSXNOMD3LT5FGG6ECOIWLK7PMJ3KFXEN`](https://stellar.expert/explorer/testnet/account/GB4C37KSCSSGVP2ZYAN5MEFORSXNOMD3LT5FGG6ECOIWLK7PMJ3KFXEN)
- setup tx: [`35520f676274abfeb4a3fd197fd6d5574c49c58ce06f157212457a6574af1566`](https://stellar.expert/explorer/testnet/tx/35520f676274abfeb4a3fd197fd6d5574c49c58ce06f157212457a6574af1566)
- control tx: [`eb450f6f32ee2c88f2c4fb3b7045e5566e33bc0b0e2683689b83e3e4955712a1`](https://stellar.expert/explorer/testnet/tx/eb450f6f32ee2c88f2c4fb3b7045e5566e33bc0b0e2683689b83e3e4955712a1)
- every point: before alice claims: CONTAINED; before bob claims: CONTAINED; before carol claims: CONTAINED
- alice claims: ok tx [`5a09accb41cfa93957571b7f3a30e3ec995f2b9e512d0626fcb5466d3adfee9b`](https://stellar.expert/explorer/testnet/tx/5a09accb41cfa93957571b7f3a30e3ec995f2b9e512d0626fcb5466d3adfee9b)
- bob claims: ok tx [`7175094d95eb7d9ebc7559798bc3baf393223bddbfb692d49f867ce2130608b9`](https://stellar.expert/explorer/testnet/tx/7175094d95eb7d9ebc7559798bc3baf393223bddbfb692d49f867ce2130608b9)
- carol claims: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- final balances: payer 0, alice 50, bob 30, carol 0, contract 20

### clawback carol

- issuer: [`GB54RXQRZ7UYQAP5CIUX2COCFVCMJ5KL2DMMB7HC4IPJWKHOPCBBQKA2`](https://stellar.expert/explorer/testnet/account/GB54RXQRZ7UYQAP5CIUX2COCFVCMJ5KL2DMMB7HC4IPJWKHOPCBBQKA2)
- asset contract: [`CAIZU7XSQOLASNX7IVM6A2QM4DN3L4D3MVHWJA6IQ64G534MF5NNRGXP`](https://stellar.expert/explorer/testnet/contract/CAIZU7XSQOLASNX7IVM6A2QM4DN3L4D3MVHWJA6IQ64G534MF5NNRGXP)
- contract under test: [`CAKWMMGW3WIZZ62M4GXRK7DT7DY2XVSEIOKMS7LT3EUOIH53HMCUEMUN`](https://stellar.expert/explorer/testnet/contract/CAKWMMGW3WIZZ62M4GXRK7DT7DY2XVSEIOKMS7LT3EUOIH53HMCUEMUN)
- party payer: [`GD46ORXPIP6M4P2V4OFSFEGH5AP4WXD6GTCQWPJ6PK3WUEISHNGMSWJG`](https://stellar.expert/explorer/testnet/account/GD46ORXPIP6M4P2V4OFSFEGH5AP4WXD6GTCQWPJ6PK3WUEISHNGMSWJG)
- party alice: [`GC7A75PPVIY6X2NU23VGT5ZZCL7NI64SSMYGJKN6LERMPDZYGQBEGMNU`](https://stellar.expert/explorer/testnet/account/GC7A75PPVIY6X2NU23VGT5ZZCL7NI64SSMYGJKN6LERMPDZYGQBEGMNU)
- party bob: [`GBR5LSAFMX5KVPUUACOJ7MW6BG426TX5OS5RK2DKWEHWBRMUM7FHQE2E`](https://stellar.expert/explorer/testnet/account/GBR5LSAFMX5KVPUUACOJ7MW6BG426TX5OS5RK2DKWEHWBRMUM7FHQE2E)
- party carol: [`GAMKML5KITD5APCXLJPIQWX6TREZ3B3YW3VP5G76X2MP6ZOZ3G4PGBWM`](https://stellar.expert/explorer/testnet/account/GAMKML5KITD5APCXLJPIQWX6TREZ3B3YW3VP5G76X2MP6ZOZ3G4PGBWM)
- setup tx: [`0b43977b5d197f16ab2ed62068ab2eab91bfc14ca7c40edaea8fb7035b508fc6`](https://stellar.expert/explorer/testnet/tx/0b43977b5d197f16ab2ed62068ab2eab91bfc14ca7c40edaea8fb7035b508fc6)
- no control applied: the target held no tokens at any tested point, so there was nothing to claw back
- alice claims: ok tx [`e54122d1b46e9272464c20da0e4840bdfb1d44d7843f3e01f55b660d1ea3e1a2`](https://stellar.expert/explorer/testnet/tx/e54122d1b46e9272464c20da0e4840bdfb1d44d7843f3e01f55b660d1ea3e1a2)
- bob claims: ok tx [`18830bc2ca1b380c709d98baa649b1d4b0fcf2400aeff6058f1681c2d0d534d1`](https://stellar.expert/explorer/testnet/tx/18830bc2ca1b380c709d98baa649b1d4b0fcf2400aeff6058f1681c2d0d534d1)
- carol claims: ok tx [`400115eaa7e455fc7b8affe86751ba9f5ace4cf05fd3d2dd6cd3a2db5d4e000e`](https://stellar.expert/explorer/testnet/tx/400115eaa7e455fc7b8affe86751ba9f5ace4cf05fd3d2dd6cd3a2db5d4e000e)
- final balances: payer 0, alice 50, bob 30, carol 20, contract 0

