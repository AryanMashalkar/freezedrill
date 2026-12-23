# FreezeDrill: timelock

Network: testnet. Each control was tried before: `payer deposits`, `bob claims`, `carol claims instead`.
Each row and run shows the worst of those points.

**PASS: no avoidable harm beyond the target in the 7 of 8 cells exercised**  
**4 INHERENT, others DO lose out, but the asset contract refused the target's own money and contract code cannot override that: freeze contract, clawback contract, freeze payer, clawback payer**  
**1 NOT_EXERCISED, so not covered by this result: clawback carol**  

| Target | Control | Verdict | Before step | Harmed | Stuck | Failed steps |
| --- | --- | --- | --- | --- | --- | --- |
| contract | freeze | INHERENT | bob claims | bob | 100 | bob claims: asset contract BalanceDeauthorizedError (#11): balance is deauthorized; carol claims instead: asset contract BalanceDeauthorizedError (#11): balance is deauthorized |
| contract | clawback | INHERENT | bob claims | bob | 0 | bob claims: asset contract BalanceError (#10); carol claims instead: asset contract BalanceError (#10) |
| payer | freeze | INHERENT | payer deposits | bob | 0 | payer deposits: asset contract BalanceDeauthorizedError (#11): balance is deauthorized; bob claims: the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction); carol claims instead: the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) |
| payer | clawback | INHERENT | payer deposits | bob | 0 | payer deposits: asset contract BalanceError (#10); bob claims: the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction); carol claims instead: the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) |
| bob | freeze | CONTAINED | payer deposits | - | 0 | bob claims: asset contract BalanceDeauthorizedError (#11): balance is deauthorized |
| bob | clawback | CONTAINED | carol claims instead | - | 0 | carol claims instead: the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) |
| carol | freeze | NO_EFFECT | payer deposits | - | 0 | carol claims instead: the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) |
| carol | clawback | NOT_EXERCISED | - | - | 0 | carol claims instead: the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) |

## Runs

### baseline

- issuer: [`GDAYTN665AWDOO6LAX376T3D5MU3L7AMFHJNKZHH7DL4GW6QHTP4IKSR`](https://stellar.expert/explorer/testnet/account/GDAYTN665AWDOO6LAX376T3D5MU3L7AMFHJNKZHH7DL4GW6QHTP4IKSR)
- asset contract: [`CAIPXV6T6UJGG6PVBWMGXWIW3UFIPMY4RSTFBCHMAJOJXIOBPMYCYY4K`](https://stellar.expert/explorer/testnet/contract/CAIPXV6T6UJGG6PVBWMGXWIW3UFIPMY4RSTFBCHMAJOJXIOBPMYCYY4K)
- contract under test: [`CCWWG6F7P7TDTXQEBPO3PIGFFZESL52L24H62WZMMRL6NPK4LYULNOLD`](https://stellar.expert/explorer/testnet/contract/CCWWG6F7P7TDTXQEBPO3PIGFFZESL52L24H62WZMMRL6NPK4LYULNOLD)
- party payer: [`GAFTKIK3FJM4Y5CAI4IUIFAYPP5CF6WA2BFIWL2Z4FXCQ4M7ALLTA2GX`](https://stellar.expert/explorer/testnet/account/GAFTKIK3FJM4Y5CAI4IUIFAYPP5CF6WA2BFIWL2Z4FXCQ4M7ALLTA2GX)
- party bob: [`GDSL47OMTMMLKRXEOWEVO2KJXHE573JCZXSGVA7YAL4TUTKJNA5XLUC4`](https://stellar.expert/explorer/testnet/account/GDSL47OMTMMLKRXEOWEVO2KJXHE573JCZXSGVA7YAL4TUTKJNA5XLUC4)
- party carol: [`GA3SN53OA2UR23BWZNZXQK7MQF74D5PAYPBMERVCH3IYH6CAONJHKJW6`](https://stellar.expert/explorer/testnet/account/GA3SN53OA2UR23BWZNZXQK7MQF74D5PAYPBMERVCH3IYH6CAONJHKJW6)
- payer deposits: ok tx [`70b5350773586c97f1c3485620f66c106c41434f1f2f265cc13f2ec8649cc583`](https://stellar.expert/explorer/testnet/tx/70b5350773586c97f1c3485620f66c106c41434f1f2f265cc13f2ec8649cc583)
- bob claims: ok tx [`a1e5d7790073c20d3d7648cfa132b85a5d61daec3daaffd061acb8e05c420749`](https://stellar.expert/explorer/testnet/tx/a1e5d7790073c20d3d7648cfa132b85a5d61daec3daaffd061acb8e05c420749)
- carol claims instead: FAILED, the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) (failed in simulation, no transaction)
- final balances: payer 0, bob 100, carol 0, contract 0

### freeze contract

- issuer: [`GAF6YZBK665LZJEQQVYQQBN5OJTTLUKT6X4AIXW3MH57BVVMR52HSHOE`](https://stellar.expert/explorer/testnet/account/GAF6YZBK665LZJEQQVYQQBN5OJTTLUKT6X4AIXW3MH57BVVMR52HSHOE)
- asset contract: [`CB3VSOE5H4IEALHKANBJEX6XJIJ224IBSJKSGK536LYXZ6TEZUYKDRSQ`](https://stellar.expert/explorer/testnet/contract/CB3VSOE5H4IEALHKANBJEX6XJIJ224IBSJKSGK536LYXZ6TEZUYKDRSQ)
- contract under test: [`CC5Q4BGU6XSYTFM3PQ34RSGZNQFBWXN2S4FPOIGSA3H7C6QO56TXXJCQ`](https://stellar.expert/explorer/testnet/contract/CC5Q4BGU6XSYTFM3PQ34RSGZNQFBWXN2S4FPOIGSA3H7C6QO56TXXJCQ)
- party payer: [`GB65DYP7D6MPJTWSWFRMWO6ODHVQNPRZDA5QZ2Z742FMARLF4YPY64ED`](https://stellar.expert/explorer/testnet/account/GB65DYP7D6MPJTWSWFRMWO6ODHVQNPRZDA5QZ2Z742FMARLF4YPY64ED)
- party bob: [`GD35XNVA4K5K2S5OOIIPYTL74ZSPYN4BHLBNJTSNBTZQVZ2IVW35ZYPB`](https://stellar.expert/explorer/testnet/account/GD35XNVA4K5K2S5OOIIPYTL74ZSPYN4BHLBNJTSNBTZQVZ2IVW35ZYPB)
- party carol: [`GCTLSYEUPC5JUA2423XNYARCQNS6VUTG3VRM57BGXWY2QS4VGVHWCPF6`](https://stellar.expert/explorer/testnet/account/GCTLSYEUPC5JUA2423XNYARCQNS6VUTG3VRM57BGXWY2QS4VGVHWCPF6)
- control tx: [`ca57d78c58876ac5c84baabbe7cb3f58c6fb05e465a151cee750d1d34ac1ee56`](https://stellar.expert/explorer/testnet/tx/ca57d78c58876ac5c84baabbe7cb3f58c6fb05e465a151cee750d1d34ac1ee56)
- every point: before payer deposits: INHERENT; before bob claims: INHERENT; before carol claims instead: NO_EFFECT
- payer deposits: ok tx [`9b48ac9bc4419373886bf70cc2cdbafe767659a361569bac1a0eba9131614224`](https://stellar.expert/explorer/testnet/tx/9b48ac9bc4419373886bf70cc2cdbafe767659a361569bac1a0eba9131614224)
- bob claims: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- carol claims instead: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- final balances: payer 0, bob 0, carol 0, contract 100

### clawback contract

- issuer: [`GDYBHPDM7WJDLPV6Q32Y3CBVHKJ3SUUTP65O35ROR442W3ENXXYYXYLA`](https://stellar.expert/explorer/testnet/account/GDYBHPDM7WJDLPV6Q32Y3CBVHKJ3SUUTP65O35ROR442W3ENXXYYXYLA)
- asset contract: [`CAZXGVVLBZISA6LLPTPPOIIBUNKJXFQYJZQO35A4ON7WIULPURTAJIVY`](https://stellar.expert/explorer/testnet/contract/CAZXGVVLBZISA6LLPTPPOIIBUNKJXFQYJZQO35A4ON7WIULPURTAJIVY)
- contract under test: [`CCY36OHTVQH6IX2WY3LSJLJ2ZMWSTS6MEKKEULMOGHE2WK75AR7MT4C5`](https://stellar.expert/explorer/testnet/contract/CCY36OHTVQH6IX2WY3LSJLJ2ZMWSTS6MEKKEULMOGHE2WK75AR7MT4C5)
- party payer: [`GBKQCFI6ZLV2HLFHYGUTZ3WCMOL4AFIAPMJBMU22H3QA63ZHIHIZBOBZ`](https://stellar.expert/explorer/testnet/account/GBKQCFI6ZLV2HLFHYGUTZ3WCMOL4AFIAPMJBMU22H3QA63ZHIHIZBOBZ)
- party bob: [`GAJ7XTAA77ANGEBKKPOFCTOREBJKYHO7YEVCLENWY4VEEIZ5N3TZ65HC`](https://stellar.expert/explorer/testnet/account/GAJ7XTAA77ANGEBKKPOFCTOREBJKYHO7YEVCLENWY4VEEIZ5N3TZ65HC)
- party carol: [`GCUOBXMWB7MVWKMGY2PAJAOVEO7WGQDIA5AI3N234IC3MGU6QVYJLSRU`](https://stellar.expert/explorer/testnet/account/GCUOBXMWB7MVWKMGY2PAJAOVEO7WGQDIA5AI3N234IC3MGU6QVYJLSRU)
- control tx: [`5661d7d536f18039b452d98334089e4f2d409e9507a8e580c9bc2ec2ccda86a8`](https://stellar.expert/explorer/testnet/tx/5661d7d536f18039b452d98334089e4f2d409e9507a8e580c9bc2ec2ccda86a8)
- every point: before bob claims: INHERENT
- payer deposits: ok tx [`2c4d82a6ab4a485801ffda4e3e9b987d05b782b28ded2f0b519b07086dd09533`](https://stellar.expert/explorer/testnet/tx/2c4d82a6ab4a485801ffda4e3e9b987d05b782b28ded2f0b519b07086dd09533)
- bob claims: FAILED, asset contract BalanceError (#10) (failed in simulation, no transaction)
- carol claims instead: FAILED, asset contract BalanceError (#10) (failed in simulation, no transaction)
- final balances: payer 0, bob 0, carol 0, contract 0

### freeze payer

- issuer: [`GDOK4CTFRY6RGOT2RYFO3SLEDYAHDONXOQXSMDUMZPMR3PLXSMZHGMP4`](https://stellar.expert/explorer/testnet/account/GDOK4CTFRY6RGOT2RYFO3SLEDYAHDONXOQXSMDUMZPMR3PLXSMZHGMP4)
- asset contract: [`CDS4EJE5TXCXJ543JCX5QTYMDZX6YS4SWITBTDCUURCNWGPUL5HQUAQT`](https://stellar.expert/explorer/testnet/contract/CDS4EJE5TXCXJ543JCX5QTYMDZX6YS4SWITBTDCUURCNWGPUL5HQUAQT)
- contract under test: [`CAQYMBFITGFX3BFI7W5IOEZ3LVLGUVE5HKZFPFGFOXPH2VEFX4VH75KQ`](https://stellar.expert/explorer/testnet/contract/CAQYMBFITGFX3BFI7W5IOEZ3LVLGUVE5HKZFPFGFOXPH2VEFX4VH75KQ)
- party payer: [`GBVOT5I5VI2JVWCSIBKWG25QBON7LBGDPUW74HEGASYIPIA37KXP35TE`](https://stellar.expert/explorer/testnet/account/GBVOT5I5VI2JVWCSIBKWG25QBON7LBGDPUW74HEGASYIPIA37KXP35TE)
- party bob: [`GDFGNRPO76SWMFYUZZ6OKSL5GSJKIUMNCS2AQZTDA22OVZPBHKTVQS45`](https://stellar.expert/explorer/testnet/account/GDFGNRPO76SWMFYUZZ6OKSL5GSJKIUMNCS2AQZTDA22OVZPBHKTVQS45)
- party carol: [`GDVN6SGVBPH5TTJSXBQJPEIXFIAC46AVDOZG6QCMZGKTIZ6GGQVZFMO7`](https://stellar.expert/explorer/testnet/account/GDVN6SGVBPH5TTJSXBQJPEIXFIAC46AVDOZG6QCMZGKTIZ6GGQVZFMO7)
- control tx: [`c6821d1f945289abb058768c9121a296b73acc38c99b83c148dc6a037964321b`](https://stellar.expert/explorer/testnet/tx/c6821d1f945289abb058768c9121a296b73acc38c99b83c148dc6a037964321b)
- every point: before payer deposits: INHERENT; before bob claims: NO_EFFECT; before carol claims instead: NO_EFFECT
- payer deposits: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- bob claims: FAILED, the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) (failed in simulation, no transaction)
- carol claims instead: FAILED, the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) (failed in simulation, no transaction)
- final balances: payer 100, bob 0, carol 0, contract 0

### clawback payer

- issuer: [`GCPUDOISCGAOWK7RLXE6LS5FBU6MPN5NLWQ54DWOH5QKB7AS4T3LMQWJ`](https://stellar.expert/explorer/testnet/account/GCPUDOISCGAOWK7RLXE6LS5FBU6MPN5NLWQ54DWOH5QKB7AS4T3LMQWJ)
- asset contract: [`CCPMJRLSMLNUVYSFVMA7OPCEXVNSBMGEGCUOGNBDEYECHIQSFUDPBMV7`](https://stellar.expert/explorer/testnet/contract/CCPMJRLSMLNUVYSFVMA7OPCEXVNSBMGEGCUOGNBDEYECHIQSFUDPBMV7)
- contract under test: [`CDURPYP24MVFVHTPFKNTN2VTN5D4KMFQSTCWILGLZWNSNQQLSLQ6A4PA`](https://stellar.expert/explorer/testnet/contract/CDURPYP24MVFVHTPFKNTN2VTN5D4KMFQSTCWILGLZWNSNQQLSLQ6A4PA)
- party payer: [`GDWCUI2QWO4UPQ5WMY746XCGFMP2ZD3B2DUGB32QRSVGL24FBTDNDVYK`](https://stellar.expert/explorer/testnet/account/GDWCUI2QWO4UPQ5WMY746XCGFMP2ZD3B2DUGB32QRSVGL24FBTDNDVYK)
- party bob: [`GCEUCZLS2DZRF6I2R5REWFQKSIBVVMEOVYEZIVVD7DQOD4R6CCI5DIAF`](https://stellar.expert/explorer/testnet/account/GCEUCZLS2DZRF6I2R5REWFQKSIBVVMEOVYEZIVVD7DQOD4R6CCI5DIAF)
- party carol: [`GAJULZLK47IZQNZKITMJUD5WKITG2LAAMC4MAMBEAIHHKRBFLKXECMHW`](https://stellar.expert/explorer/testnet/account/GAJULZLK47IZQNZKITMJUD5WKITG2LAAMC4MAMBEAIHHKRBFLKXECMHW)
- control tx: [`b49b32bef9ef378b0bd8156c478d0af3f9836caea3c1c700b123e15216701e18`](https://stellar.expert/explorer/testnet/tx/b49b32bef9ef378b0bd8156c478d0af3f9836caea3c1c700b123e15216701e18)
- every point: before payer deposits: INHERENT
- payer deposits: FAILED, asset contract BalanceError (#10) (failed in simulation, no transaction)
- bob claims: FAILED, the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) (failed in simulation, no transaction)
- carol claims instead: FAILED, the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) (failed in simulation, no transaction)
- final balances: payer 0, bob 0, carol 0, contract 0

### freeze bob

- issuer: [`GAZ443ZQ3J4VBZRHJUM7QLXOJKJVPNPJMJVTEUZBQSMXHZNUWVJZYVRE`](https://stellar.expert/explorer/testnet/account/GAZ443ZQ3J4VBZRHJUM7QLXOJKJVPNPJMJVTEUZBQSMXHZNUWVJZYVRE)
- asset contract: [`CB55J5XV7U3MI6T47VEPA4R7DLW6P2M4JS6LWROPUMPEPYLDVACYACB7`](https://stellar.expert/explorer/testnet/contract/CB55J5XV7U3MI6T47VEPA4R7DLW6P2M4JS6LWROPUMPEPYLDVACYACB7)
- contract under test: [`CB5OLI7APTW7NCQ4645CE6FHQ65LGRF64ULQIQR2W3M2LAETH3X4HRT6`](https://stellar.expert/explorer/testnet/contract/CB5OLI7APTW7NCQ4645CE6FHQ65LGRF64ULQIQR2W3M2LAETH3X4HRT6)
- party payer: [`GCUHPWF6FP5QQV7RE7WLPWEKJ7YERWOIS73HER4HSZQ7EW7RGVAIAADO`](https://stellar.expert/explorer/testnet/account/GCUHPWF6FP5QQV7RE7WLPWEKJ7YERWOIS73HER4HSZQ7EW7RGVAIAADO)
- party bob: [`GC6AXQNRBJ2VEAYQ43EHYSBM56AMNW4ED7BGDIHWAZBCUCMUI4M3VJQE`](https://stellar.expert/explorer/testnet/account/GC6AXQNRBJ2VEAYQ43EHYSBM56AMNW4ED7BGDIHWAZBCUCMUI4M3VJQE)
- party carol: [`GBJKJV6XLUVSCOS3RMVPBVOVGWRSZSFSXJI6L733WZFLZQGV6O67NOJR`](https://stellar.expert/explorer/testnet/account/GBJKJV6XLUVSCOS3RMVPBVOVGWRSZSFSXJI6L733WZFLZQGV6O67NOJR)
- control tx: [`64b1bfeceafcde15de242111f90ae211402b4c2b4f449953524b2ede86fe6337`](https://stellar.expert/explorer/testnet/tx/64b1bfeceafcde15de242111f90ae211402b4c2b4f449953524b2ede86fe6337)
- every point: before payer deposits: CONTAINED; before bob claims: CONTAINED; before carol claims instead: NO_EFFECT
- payer deposits: ok tx [`4eb63aa89772e6bd7a958aa62276d976fd0a314f54a5634da3c2bf59670808c9`](https://stellar.expert/explorer/testnet/tx/4eb63aa89772e6bd7a958aa62276d976fd0a314f54a5634da3c2bf59670808c9)
- bob claims: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- carol claims instead: ok tx [`d9836ca0275e40dca1420ba2fc71f640896222734ab6e61628167161c785b205`](https://stellar.expert/explorer/testnet/tx/d9836ca0275e40dca1420ba2fc71f640896222734ab6e61628167161c785b205)
- final balances: payer 0, bob 0, carol 100, contract 0

### clawback bob

- issuer: [`GDNJFKCJ3Z2RD5BKTVSAFPWGQY27F4JUBZRYJAXNMW4LZ2AQITVKGHHS`](https://stellar.expert/explorer/testnet/account/GDNJFKCJ3Z2RD5BKTVSAFPWGQY27F4JUBZRYJAXNMW4LZ2AQITVKGHHS)
- asset contract: [`CALEH5RLLP6OU7P4H462QNOY2GWUNTYEXNAOQIO56357BYLOQWK7GCOJ`](https://stellar.expert/explorer/testnet/contract/CALEH5RLLP6OU7P4H462QNOY2GWUNTYEXNAOQIO56357BYLOQWK7GCOJ)
- contract under test: [`CADAOVU2OGLPW26NLM7BQ36WSNDVKPWUUO6FDRTYIZEPDSZ7BC4EEPHR`](https://stellar.expert/explorer/testnet/contract/CADAOVU2OGLPW26NLM7BQ36WSNDVKPWUUO6FDRTYIZEPDSZ7BC4EEPHR)
- party payer: [`GBKZU2ARWJIE3VRKL4E4EODTWG2XUZC2HV6Q24TRDW6TSPHQFGSMKDW6`](https://stellar.expert/explorer/testnet/account/GBKZU2ARWJIE3VRKL4E4EODTWG2XUZC2HV6Q24TRDW6TSPHQFGSMKDW6)
- party bob: [`GC3NBQU7HPQWX7MIM5UDHYTYGUS4F2FTGQWYLKQQQQFGPAENMWWRWSJ2`](https://stellar.expert/explorer/testnet/account/GC3NBQU7HPQWX7MIM5UDHYTYGUS4F2FTGQWYLKQQQQFGPAENMWWRWSJ2)
- party carol: [`GAYAFGE6EK246YTOOM7JF7JYZ6U6QAZ6ANXHUYMPMO6MM2CDSTS5ADBB`](https://stellar.expert/explorer/testnet/account/GAYAFGE6EK246YTOOM7JF7JYZ6U6QAZ6ANXHUYMPMO6MM2CDSTS5ADBB)
- control tx: [`5c42355b3d73672bde93a0156fb0b55a1d42f80465e69ab62792da551538df34`](https://stellar.expert/explorer/testnet/tx/5c42355b3d73672bde93a0156fb0b55a1d42f80465e69ab62792da551538df34)
- every point: before carol claims instead: CONTAINED
- payer deposits: ok tx [`cc2f6d82027cfec5f5f686f0fa9af71e8e88db1bbc7d813ca5517e4ad8550c07`](https://stellar.expert/explorer/testnet/tx/cc2f6d82027cfec5f5f686f0fa9af71e8e88db1bbc7d813ca5517e4ad8550c07)
- bob claims: ok tx [`d9ae5f5d169128fa7398c05a4e3c5ac2e0bb4e326da8fbd1030e71dc2dac977f`](https://stellar.expert/explorer/testnet/tx/d9ae5f5d169128fa7398c05a4e3c5ac2e0bb4e326da8fbd1030e71dc2dac977f)
- carol claims instead: FAILED, the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) (failed in simulation, no transaction)
- final balances: payer 0, bob 0, carol 0, contract 0

### freeze carol

- issuer: [`GBJWL2S4NVEFMWIPMXIN2YH5GHCXC7Y26FTLTVBWXK7A3NFCQSK5EI2P`](https://stellar.expert/explorer/testnet/account/GBJWL2S4NVEFMWIPMXIN2YH5GHCXC7Y26FTLTVBWXK7A3NFCQSK5EI2P)
- asset contract: [`CAJYRUL5DNFEIP6J6QQUX4P4QTGOS54QEZFA3QKWACK2QSUWTJOJM3SU`](https://stellar.expert/explorer/testnet/contract/CAJYRUL5DNFEIP6J6QQUX4P4QTGOS54QEZFA3QKWACK2QSUWTJOJM3SU)
- contract under test: [`CCXSTNZTQS4H2ZELZ5VG7YJLR2QKMJYOXZPQPSP7V3LLQ5OIFF5DRLBV`](https://stellar.expert/explorer/testnet/contract/CCXSTNZTQS4H2ZELZ5VG7YJLR2QKMJYOXZPQPSP7V3LLQ5OIFF5DRLBV)
- party payer: [`GDHBHGDVNJJSCSIVED4BFJU2X2KAQJHLJ2UYWVMY7BF4JQVKTW2O2K76`](https://stellar.expert/explorer/testnet/account/GDHBHGDVNJJSCSIVED4BFJU2X2KAQJHLJ2UYWVMY7BF4JQVKTW2O2K76)
- party bob: [`GAYBNJ4KEGAAGZZJZK36BGAHGER4VOKZ3CDJFNC6MSV3TUGBGRBNXZ76`](https://stellar.expert/explorer/testnet/account/GAYBNJ4KEGAAGZZJZK36BGAHGER4VOKZ3CDJFNC6MSV3TUGBGRBNXZ76)
- party carol: [`GCH2N2LIV6VRPZWJCIAAAYQM5SQI43T7GPT6U4HESV3AIJYM75M3QIW2`](https://stellar.expert/explorer/testnet/account/GCH2N2LIV6VRPZWJCIAAAYQM5SQI43T7GPT6U4HESV3AIJYM75M3QIW2)
- control tx: [`629afbfc118e898eaa931f4f21a7daed21780dec34e640c95551bffea3c808ee`](https://stellar.expert/explorer/testnet/tx/629afbfc118e898eaa931f4f21a7daed21780dec34e640c95551bffea3c808ee)
- every point: before payer deposits: NO_EFFECT; before bob claims: NO_EFFECT; before carol claims instead: NO_EFFECT
- payer deposits: ok tx [`7c7335725864e866560ee797e85d33d89de80ca9545766d2ebb9e597db959265`](https://stellar.expert/explorer/testnet/tx/7c7335725864e866560ee797e85d33d89de80ca9545766d2ebb9e597db959265)
- bob claims: ok tx [`1ff0db80716eecdb2f4c822e7617388ace76b6b3f6246422738bd2655b690e5b`](https://stellar.expert/explorer/testnet/tx/1ff0db80716eecdb2f4c822e7617388ace76b6b3f6246422738bd2655b690e5b)
- carol claims instead: FAILED, the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) (failed in simulation, no transaction)
- final balances: payer 0, bob 100, carol 0, contract 0

### clawback carol

- issuer: [`GBF3A2JFNOCUPGHWYS6WJOBVKDJNC67I5PKOBOGIB6RZFQMELH7KTOPD`](https://stellar.expert/explorer/testnet/account/GBF3A2JFNOCUPGHWYS6WJOBVKDJNC67I5PKOBOGIB6RZFQMELH7KTOPD)
- asset contract: [`CDHCQSICCWFWEGJDD5SPPX44I5FYMRWZ6HIBAJ54TGII67CTELAWMAEL`](https://stellar.expert/explorer/testnet/contract/CDHCQSICCWFWEGJDD5SPPX44I5FYMRWZ6HIBAJ54TGII67CTELAWMAEL)
- contract under test: [`CCGS6APKI57JM5DCOMIW2IXT4BRQT5WXNJF745M22ZQ4773VOFR636BI`](https://stellar.expert/explorer/testnet/contract/CCGS6APKI57JM5DCOMIW2IXT4BRQT5WXNJF745M22ZQ4773VOFR636BI)
- party payer: [`GB6RM4DZRRY2FE7R766NQS5T3U4C3JO6VO44YIWBAX2XPFLXQNF22GIO`](https://stellar.expert/explorer/testnet/account/GB6RM4DZRRY2FE7R766NQS5T3U4C3JO6VO44YIWBAX2XPFLXQNF22GIO)
- party bob: [`GCQ5P2GIJIY6AMGN37B3RI6LWSUKQ2X7FGGL5C74CPKJKVYOJXF5JOP3`](https://stellar.expert/explorer/testnet/account/GCQ5P2GIJIY6AMGN37B3RI6LWSUKQ2X7FGGL5C74CPKJKVYOJXF5JOP3)
- party carol: [`GDQKOVVWX3XKN227FSC3DLNAHWPRG24VDH3TODTV4HTPZMGV7DG56BFQ`](https://stellar.expert/explorer/testnet/account/GDQKOVVWX3XKN227FSC3DLNAHWPRG24VDH3TODTV4HTPZMGV7DG56BFQ)
- no control applied: the target held no tokens at any tested point, so there was nothing to claw back
- payer deposits: ok tx [`44cf2fd661108af6a6cf67485282242e69ddabfd2d5fd025ed75a005f2a6e9f2`](https://stellar.expert/explorer/testnet/tx/44cf2fd661108af6a6cf67485282242e69ddabfd2d5fd025ed75a005f2a6e9f2)
- bob claims: ok tx [`e73d20dc2b663d453af062cfb63a4a4fcecf2ef377a0392b21ea90818ac0271a`](https://stellar.expert/explorer/testnet/tx/e73d20dc2b663d453af062cfb63a4a4fcecf2ef377a0392b21ea90818ac0271a)
- carol claims instead: FAILED, the contract trapped (panic, failed unwrap or assertion): Error(WasmVm, InvalidAction) (failed in simulation, no transaction)
- final balances: payer 0, bob 100, carol 0, contract 0

