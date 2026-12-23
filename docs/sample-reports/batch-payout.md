# FreezeDrill: batch-payout

Network: testnet. Each control was tried before: `distribute`.
Each row and run shows the worst of those points.

**FAIL: 3 of 10 cells harm someone other than the target**  
**2 INHERENT, others DO lose out, but the asset contract refused the target's own money and contract code cannot override that: freeze contract, clawback contract**  
**4 NOT_EXERCISED, so not covered by this result: clawback payer, clawback alice, clawback bob, clawback carol**  

| Target | Control | Verdict | Before step | Harmed | Stuck | Failed steps |
| --- | --- | --- | --- | --- | --- | --- |
| contract | freeze | INHERENT | distribute | alice, bob, carol | 100 | distribute: asset contract BalanceDeauthorizedError (#11): balance is deauthorized |
| contract | clawback | INHERENT | distribute | alice, bob, carol | 0 | distribute: asset contract BalanceError (#10) |
| payer | freeze | NO_EFFECT | distribute | - | 0 | - |
| payer | clawback | NOT_EXERCISED | - | - | 0 | - |
| alice | freeze | FUNDS_STUCK | distribute | bob, carol | 50 | distribute: asset contract BalanceDeauthorizedError (#11): balance is deauthorized |
| alice | clawback | NOT_EXERCISED | - | - | 0 | - |
| bob | freeze | FUNDS_STUCK | distribute | alice, carol | 70 | distribute: asset contract BalanceDeauthorizedError (#11): balance is deauthorized |
| bob | clawback | NOT_EXERCISED | - | - | 0 | - |
| carol | freeze | FUNDS_STUCK | distribute | alice, bob | 80 | distribute: asset contract BalanceDeauthorizedError (#11): balance is deauthorized |
| carol | clawback | NOT_EXERCISED | - | - | 0 | - |

## Runs

### baseline

- issuer: [`GBJG4FYL74TMDXJZ6YJVL3OKORSPKCUXLPKN7ZWIR7ZF6IFZWF4F5L5W`](https://stellar.expert/explorer/testnet/account/GBJG4FYL74TMDXJZ6YJVL3OKORSPKCUXLPKN7ZWIR7ZF6IFZWF4F5L5W)
- asset contract: [`CCXELHYY4YLE5TCQFSJCWNEGKBYR2522VL3ZBCAC6YBLU43R6IZP7KRC`](https://stellar.expert/explorer/testnet/contract/CCXELHYY4YLE5TCQFSJCWNEGKBYR2522VL3ZBCAC6YBLU43R6IZP7KRC)
- contract under test: [`CBJM7DQEE3PCPXYPDL3ME7BALQTA5UGPZS2G3INE3NVBTSVVZH65WYCB`](https://stellar.expert/explorer/testnet/contract/CBJM7DQEE3PCPXYPDL3ME7BALQTA5UGPZS2G3INE3NVBTSVVZH65WYCB)
- party payer: [`GAAWDMONX2FGMOTEVRPWXOE2VSUMG7A7SOHIBIPHOVH3GPOIDMROCW7Y`](https://stellar.expert/explorer/testnet/account/GAAWDMONX2FGMOTEVRPWXOE2VSUMG7A7SOHIBIPHOVH3GPOIDMROCW7Y)
- party alice: [`GAMXS7NXBUR5KH3J5RHTSDNBPPLZV77PNO6HCRK2FMVUE5NAADIXWGAT`](https://stellar.expert/explorer/testnet/account/GAMXS7NXBUR5KH3J5RHTSDNBPPLZV77PNO6HCRK2FMVUE5NAADIXWGAT)
- party bob: [`GC3JDRGKWLMFEUFB2RJPZHIRC36HXM54LRL4X7BMQDLQRHFEY6WUADOD`](https://stellar.expert/explorer/testnet/account/GC3JDRGKWLMFEUFB2RJPZHIRC36HXM54LRL4X7BMQDLQRHFEY6WUADOD)
- party carol: [`GCN7XPV2DP47PL3TSABZAZEGR3MTQMULUGOLGKBI22BJXJAYQMCRLKDX`](https://stellar.expert/explorer/testnet/account/GCN7XPV2DP47PL3TSABZAZEGR3MTQMULUGOLGKBI22BJXJAYQMCRLKDX)
- setup tx: [`fabfa082fa50628730cf75f10e7bf9efa708b5a506d9bdef138d8c65c1001b8c`](https://stellar.expert/explorer/testnet/tx/fabfa082fa50628730cf75f10e7bf9efa708b5a506d9bdef138d8c65c1001b8c)
- distribute: ok tx [`00944187381eb283b97b129e0b9a3fa2b2d719b2cb7855450c3adf0a21b48e63`](https://stellar.expert/explorer/testnet/tx/00944187381eb283b97b129e0b9a3fa2b2d719b2cb7855450c3adf0a21b48e63)
- final balances: payer 0, alice 50, bob 30, carol 20, contract 0

### freeze contract

- issuer: [`GCCFGGSZYQBBZ4ISZEPIMLPRY2JPU3TCJ2YUGFC2ETH7QUM4GNDK4ZH4`](https://stellar.expert/explorer/testnet/account/GCCFGGSZYQBBZ4ISZEPIMLPRY2JPU3TCJ2YUGFC2ETH7QUM4GNDK4ZH4)
- asset contract: [`CCUS7BXKOPLKZ5VS5TNCCXQJDSVKKRJGCKZP6ANDXGY7RWMVQ7EX7ZV5`](https://stellar.expert/explorer/testnet/contract/CCUS7BXKOPLKZ5VS5TNCCXQJDSVKKRJGCKZP6ANDXGY7RWMVQ7EX7ZV5)
- contract under test: [`CBCWZWZIFLSQNHA4VV4FWZFNWIUN64UP67F6TQ6XXKMPK332LTN6JPM5`](https://stellar.expert/explorer/testnet/contract/CBCWZWZIFLSQNHA4VV4FWZFNWIUN64UP67F6TQ6XXKMPK332LTN6JPM5)
- party payer: [`GARJAY26MNHKB3BUJTYICMUR4MV57YFK3BZUF3NJTIWHURQJTGKGH4RJ`](https://stellar.expert/explorer/testnet/account/GARJAY26MNHKB3BUJTYICMUR4MV57YFK3BZUF3NJTIWHURQJTGKGH4RJ)
- party alice: [`GBQGVYBNUBY2SHSI3J27UULQ5WHYU7FAMQBDIKAPKIPQO4NLG63WPLB5`](https://stellar.expert/explorer/testnet/account/GBQGVYBNUBY2SHSI3J27UULQ5WHYU7FAMQBDIKAPKIPQO4NLG63WPLB5)
- party bob: [`GDKC4P53GDNBG4Z3AXSJOOV2NAGS6QYFJ5DEJWRLLYO5V5PJFTP7HWEN`](https://stellar.expert/explorer/testnet/account/GDKC4P53GDNBG4Z3AXSJOOV2NAGS6QYFJ5DEJWRLLYO5V5PJFTP7HWEN)
- party carol: [`GCKTZIX4WLWSG3KCPEB5AAPZD6QXLGFDFGHWBRO3YYFTPNS2CP77WNMX`](https://stellar.expert/explorer/testnet/account/GCKTZIX4WLWSG3KCPEB5AAPZD6QXLGFDFGHWBRO3YYFTPNS2CP77WNMX)
- setup tx: [`188e680992df013be46a4a4bef5614693ddf8b310985c205b3e00893e6551a57`](https://stellar.expert/explorer/testnet/tx/188e680992df013be46a4a4bef5614693ddf8b310985c205b3e00893e6551a57)
- control tx: [`435d20356ae3946d4e3ba304bc8cc2812785c0eaad639f34589064045e2723a2`](https://stellar.expert/explorer/testnet/tx/435d20356ae3946d4e3ba304bc8cc2812785c0eaad639f34589064045e2723a2)
- every point: before distribute: INHERENT
- distribute: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- final balances: payer 0, alice 0, bob 0, carol 0, contract 100

### clawback contract

- issuer: [`GDPB2JVD6RLMBHSAAGHUTWEB3CJRFN3TUVSNRYGRM3FRV5666W4HHYRV`](https://stellar.expert/explorer/testnet/account/GDPB2JVD6RLMBHSAAGHUTWEB3CJRFN3TUVSNRYGRM3FRV5666W4HHYRV)
- asset contract: [`CA2O2BKQ6TTFFCORERCYYLXQJW36AEIXABM346BA32M4ZX3SFEYZYCMX`](https://stellar.expert/explorer/testnet/contract/CA2O2BKQ6TTFFCORERCYYLXQJW36AEIXABM346BA32M4ZX3SFEYZYCMX)
- contract under test: [`CAA2KBMMW5VXB2PKWRBJKOJZVRM7TLXQKHA76YC6CJ6WXOCKZKJOZFM3`](https://stellar.expert/explorer/testnet/contract/CAA2KBMMW5VXB2PKWRBJKOJZVRM7TLXQKHA76YC6CJ6WXOCKZKJOZFM3)
- party payer: [`GBKIQQR6S4RKBMNOOIVWBPCFYVSIKLNCHO36G63KMDAEUE557EAZTTMU`](https://stellar.expert/explorer/testnet/account/GBKIQQR6S4RKBMNOOIVWBPCFYVSIKLNCHO36G63KMDAEUE557EAZTTMU)
- party alice: [`GB2HVNQWMLI4F7N6UKX5UQAHVP2OR322DTGKYAE2EWU4Y7KUTQHGHS44`](https://stellar.expert/explorer/testnet/account/GB2HVNQWMLI4F7N6UKX5UQAHVP2OR322DTGKYAE2EWU4Y7KUTQHGHS44)
- party bob: [`GAIOOLC2XOZEFAGW4J3WS5QCR7P6GLSJUG6UFZ7QGUPKFHOBDXFQJQ6K`](https://stellar.expert/explorer/testnet/account/GAIOOLC2XOZEFAGW4J3WS5QCR7P6GLSJUG6UFZ7QGUPKFHOBDXFQJQ6K)
- party carol: [`GCCFDHE5UET5K66CHYLEDQGOG46VQOK2IXQEML3A2TEQHQQVBOGOYDS5`](https://stellar.expert/explorer/testnet/account/GCCFDHE5UET5K66CHYLEDQGOG46VQOK2IXQEML3A2TEQHQQVBOGOYDS5)
- setup tx: [`e432024fdb1a86896a9d690839d32ff17e32d555f4150a89b796013333c7fd1f`](https://stellar.expert/explorer/testnet/tx/e432024fdb1a86896a9d690839d32ff17e32d555f4150a89b796013333c7fd1f)
- control tx: [`0b0f90aa6379077cde1d6a03599e811e82078f4772296e69eba8375da1cb5467`](https://stellar.expert/explorer/testnet/tx/0b0f90aa6379077cde1d6a03599e811e82078f4772296e69eba8375da1cb5467)
- every point: before distribute: INHERENT
- distribute: FAILED, asset contract BalanceError (#10) (failed in simulation, no transaction)
- final balances: payer 0, alice 0, bob 0, carol 0, contract 0

### freeze payer

- issuer: [`GBX6VKVL4MGMQZA5655Q4USV3APMKKPAIHCR5CIH45PGQ257KI4H26TN`](https://stellar.expert/explorer/testnet/account/GBX6VKVL4MGMQZA5655Q4USV3APMKKPAIHCR5CIH45PGQ257KI4H26TN)
- asset contract: [`CAL6MR2R2R43PMGCV5KG5HSNDY226TFD52C74FVUJYGHTIZAFAOB2QKI`](https://stellar.expert/explorer/testnet/contract/CAL6MR2R2R43PMGCV5KG5HSNDY226TFD52C74FVUJYGHTIZAFAOB2QKI)
- contract under test: [`CASJYGDLJG3OKKSDIYXEB6JEOTRU4LZYRMLF5HOQQ5FOYJ27LRRZAPIO`](https://stellar.expert/explorer/testnet/contract/CASJYGDLJG3OKKSDIYXEB6JEOTRU4LZYRMLF5HOQQ5FOYJ27LRRZAPIO)
- party payer: [`GAEAIQJ4FCLMARNVQR56NMH5EIDERCSVF2XPQDK3UYUAZEGRB2XRCFIP`](https://stellar.expert/explorer/testnet/account/GAEAIQJ4FCLMARNVQR56NMH5EIDERCSVF2XPQDK3UYUAZEGRB2XRCFIP)
- party alice: [`GB5ULZQOMK4YUD4YU2B6JJEOTAM75SHY6VGUCIYX5NKII5JKV7YEBPYR`](https://stellar.expert/explorer/testnet/account/GB5ULZQOMK4YUD4YU2B6JJEOTAM75SHY6VGUCIYX5NKII5JKV7YEBPYR)
- party bob: [`GBG3NGRL7V36RTHBE324DGJC62SPICNY75AUJUYI4HCZERIP3HH2M2YU`](https://stellar.expert/explorer/testnet/account/GBG3NGRL7V36RTHBE324DGJC62SPICNY75AUJUYI4HCZERIP3HH2M2YU)
- party carol: [`GBF4WQOFR3H4VEXIWG5PD4GLKV2DZRKTZMXLK7KAAJ3POHMHNOTEOPZQ`](https://stellar.expert/explorer/testnet/account/GBF4WQOFR3H4VEXIWG5PD4GLKV2DZRKTZMXLK7KAAJ3POHMHNOTEOPZQ)
- setup tx: [`2feb76eca3b752c69a957c8e9af92a045c022bd7daf2be3100e1b6981f6f3b83`](https://stellar.expert/explorer/testnet/tx/2feb76eca3b752c69a957c8e9af92a045c022bd7daf2be3100e1b6981f6f3b83)
- control tx: [`3e0526b91e1f8c728cf8116892448326240621ae43fa22294f087a1ec026fa40`](https://stellar.expert/explorer/testnet/tx/3e0526b91e1f8c728cf8116892448326240621ae43fa22294f087a1ec026fa40)
- every point: before distribute: NO_EFFECT
- distribute: ok tx [`2bb492701db9aa43b9bb3da43fff8219797cfe6d75537696cd24cb006a6dbebd`](https://stellar.expert/explorer/testnet/tx/2bb492701db9aa43b9bb3da43fff8219797cfe6d75537696cd24cb006a6dbebd)
- final balances: payer 0, alice 50, bob 30, carol 20, contract 0

### clawback payer

- issuer: [`GBSKYLI5TJIDATECXDOBFS6KNJNZRFGJWOTCJZ6RFUYBQSLH3XQMOL6T`](https://stellar.expert/explorer/testnet/account/GBSKYLI5TJIDATECXDOBFS6KNJNZRFGJWOTCJZ6RFUYBQSLH3XQMOL6T)
- asset contract: [`CDVCTTBQZTKP3BH2RW6CQCY3UN47FOWVKO25EO2QPVWMJGABNKO3PV2N`](https://stellar.expert/explorer/testnet/contract/CDVCTTBQZTKP3BH2RW6CQCY3UN47FOWVKO25EO2QPVWMJGABNKO3PV2N)
- contract under test: [`CCTPNXHPCGC5W7B64WLXU4OHKAULUX3VV7RGPNSGOMG7YCFGW6LPFESI`](https://stellar.expert/explorer/testnet/contract/CCTPNXHPCGC5W7B64WLXU4OHKAULUX3VV7RGPNSGOMG7YCFGW6LPFESI)
- party payer: [`GBQCNL3RNCLD2CICUW4DSENK4WY7VBBPESNTAX6FYLSWEN4O42OYTDUB`](https://stellar.expert/explorer/testnet/account/GBQCNL3RNCLD2CICUW4DSENK4WY7VBBPESNTAX6FYLSWEN4O42OYTDUB)
- party alice: [`GCSTIPME6CNJKKKEID4G2ZL7DHXPJI7AATV3NOAPIE47I46L5UDIYXFJ`](https://stellar.expert/explorer/testnet/account/GCSTIPME6CNJKKKEID4G2ZL7DHXPJI7AATV3NOAPIE47I46L5UDIYXFJ)
- party bob: [`GDAPHDZ256DITVIUY4ALHT6M2RR5J5V3TM3TVP36X5ABOBPZPB44ZZUB`](https://stellar.expert/explorer/testnet/account/GDAPHDZ256DITVIUY4ALHT6M2RR5J5V3TM3TVP36X5ABOBPZPB44ZZUB)
- party carol: [`GDGQ2MWGAUL2XW4GYYQQXCSA3SOUPBAMAQJYM5OQWVTQLIIMU3V2XIV5`](https://stellar.expert/explorer/testnet/account/GDGQ2MWGAUL2XW4GYYQQXCSA3SOUPBAMAQJYM5OQWVTQLIIMU3V2XIV5)
- setup tx: [`188960bc2533c9cd7562f3a84ec8b1b47190efe153a1f75cbfc882726b595770`](https://stellar.expert/explorer/testnet/tx/188960bc2533c9cd7562f3a84ec8b1b47190efe153a1f75cbfc882726b595770)
- no control applied: the target held no tokens at any tested point, so there was nothing to claw back
- distribute: ok tx [`c5ab40f18447d7b813f5aaafbf6518c22c1491cbfb2c3fcd0a0e05c79e41b954`](https://stellar.expert/explorer/testnet/tx/c5ab40f18447d7b813f5aaafbf6518c22c1491cbfb2c3fcd0a0e05c79e41b954)
- final balances: payer 0, alice 50, bob 30, carol 20, contract 0

### freeze alice

- issuer: [`GDJ2X2JTI7XT4MQCA7M74HPB5FOKISATNLRZHVL26LSLH5NIMX7D4LGG`](https://stellar.expert/explorer/testnet/account/GDJ2X2JTI7XT4MQCA7M74HPB5FOKISATNLRZHVL26LSLH5NIMX7D4LGG)
- asset contract: [`CCEG4BYYGFKK53ZRE2UFNZHFWSHBZMEV3Q53U6VXYQHR42HL426KKJCU`](https://stellar.expert/explorer/testnet/contract/CCEG4BYYGFKK53ZRE2UFNZHFWSHBZMEV3Q53U6VXYQHR42HL426KKJCU)
- contract under test: [`CCOK2N7XJPWWDY2ULUXOCEICTW45QM2SCECS2FRDA5FLKJJSTUNAONK4`](https://stellar.expert/explorer/testnet/contract/CCOK2N7XJPWWDY2ULUXOCEICTW45QM2SCECS2FRDA5FLKJJSTUNAONK4)
- party payer: [`GCGVEK6UJMNJSGAD37Q7Q7BZQTGXG7YAGWYD2E4QK3SEKGRJVP3TEEEV`](https://stellar.expert/explorer/testnet/account/GCGVEK6UJMNJSGAD37Q7Q7BZQTGXG7YAGWYD2E4QK3SEKGRJVP3TEEEV)
- party alice: [`GDNWM62NFE5AV52XT4PHN2URMZUWK3FNQHIATPAHYGR3C45BDHCGKPWK`](https://stellar.expert/explorer/testnet/account/GDNWM62NFE5AV52XT4PHN2URMZUWK3FNQHIATPAHYGR3C45BDHCGKPWK)
- party bob: [`GC4UL5V35PJQ27NUS6ENEQEWIFHMF22U4HVWMY7PIFPY4OPIHM5F33JP`](https://stellar.expert/explorer/testnet/account/GC4UL5V35PJQ27NUS6ENEQEWIFHMF22U4HVWMY7PIFPY4OPIHM5F33JP)
- party carol: [`GCBPNWO2EYZCID5XZO6QFSDC3TPUCRNH5RCMEIY2FDEJ4RQV226UBOIO`](https://stellar.expert/explorer/testnet/account/GCBPNWO2EYZCID5XZO6QFSDC3TPUCRNH5RCMEIY2FDEJ4RQV226UBOIO)
- setup tx: [`5f17223786c0cbd74833417030af2456a9ff01f58cc415715e616fadaf93241b`](https://stellar.expert/explorer/testnet/tx/5f17223786c0cbd74833417030af2456a9ff01f58cc415715e616fadaf93241b)
- control tx: [`72cd28d867fabed56cfd196418ef4940ea41e731184633373a3f877652569649`](https://stellar.expert/explorer/testnet/tx/72cd28d867fabed56cfd196418ef4940ea41e731184633373a3f877652569649)
- every point: before distribute: FUNDS_STUCK
- distribute: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- final balances: payer 0, alice 0, bob 0, carol 0, contract 100

### clawback alice

- issuer: [`GB4VWHXAXIKXBDQ47CAGIY37EOFCQ2YTGKMVP56ROKJETLXUAQQP6HJH`](https://stellar.expert/explorer/testnet/account/GB4VWHXAXIKXBDQ47CAGIY37EOFCQ2YTGKMVP56ROKJETLXUAQQP6HJH)
- asset contract: [`CC6U4VCREA6VLDXSWIEOHFAKFZJNJH6IN2XNJ73GNVFIA5M4C2WCKVPA`](https://stellar.expert/explorer/testnet/contract/CC6U4VCREA6VLDXSWIEOHFAKFZJNJH6IN2XNJ73GNVFIA5M4C2WCKVPA)
- contract under test: [`CA5ALDHSKGXW5PNMEVZZ4VLPGHV27PEYUNV3ST5SECAP3RSOHRBQNH3D`](https://stellar.expert/explorer/testnet/contract/CA5ALDHSKGXW5PNMEVZZ4VLPGHV27PEYUNV3ST5SECAP3RSOHRBQNH3D)
- party payer: [`GCTKXH6OSZJC2DZZA5BEXR4UZ6WS754OYPLEXEI6TWRHYZVC4OESP56U`](https://stellar.expert/explorer/testnet/account/GCTKXH6OSZJC2DZZA5BEXR4UZ6WS754OYPLEXEI6TWRHYZVC4OESP56U)
- party alice: [`GDGVJPRDHJJHMV6HV7DUGJUQ6BO4BOHUH4YSLXMZ6OU33DL23TUZS7ZH`](https://stellar.expert/explorer/testnet/account/GDGVJPRDHJJHMV6HV7DUGJUQ6BO4BOHUH4YSLXMZ6OU33DL23TUZS7ZH)
- party bob: [`GDWGZYYZPNUE7MBCWKWXCMUGLAWWFZ24PMLCOTACH3LOT4NV6MSAUOGA`](https://stellar.expert/explorer/testnet/account/GDWGZYYZPNUE7MBCWKWXCMUGLAWWFZ24PMLCOTACH3LOT4NV6MSAUOGA)
- party carol: [`GA7ADRFNVOHQHCDO4POFLFKFNMFGFMUFX2L5JEAF2EWQHGXTU7AL6KAG`](https://stellar.expert/explorer/testnet/account/GA7ADRFNVOHQHCDO4POFLFKFNMFGFMUFX2L5JEAF2EWQHGXTU7AL6KAG)
- setup tx: [`2df84bf33e44d0e065df258ef06b02a32c2d3098c690bbc507f2b0185c8786b2`](https://stellar.expert/explorer/testnet/tx/2df84bf33e44d0e065df258ef06b02a32c2d3098c690bbc507f2b0185c8786b2)
- no control applied: the target held no tokens at any tested point, so there was nothing to claw back
- distribute: ok tx [`71a21ae7eae72388d29d2cc1bd5250898ec53f9279e4f22b167ce23da6ef5347`](https://stellar.expert/explorer/testnet/tx/71a21ae7eae72388d29d2cc1bd5250898ec53f9279e4f22b167ce23da6ef5347)
- final balances: payer 0, alice 50, bob 30, carol 20, contract 0

### freeze bob

- issuer: [`GARZ4KNO5OUODTQTQOWBL6TUEHGQHSGK3T6JUHQROX5ZB7FPRML2W4PK`](https://stellar.expert/explorer/testnet/account/GARZ4KNO5OUODTQTQOWBL6TUEHGQHSGK3T6JUHQROX5ZB7FPRML2W4PK)
- asset contract: [`CCSABVWPUY6LMRDSEPRNCYNPSBYMVENV36IAW66VT32DRWOHAIT27YCX`](https://stellar.expert/explorer/testnet/contract/CCSABVWPUY6LMRDSEPRNCYNPSBYMVENV36IAW66VT32DRWOHAIT27YCX)
- contract under test: [`CAZ3T42SBZS47D4YBNOWIRDOZUR3MDELWRR2EQFKN2LFNXMCZWFAUJ4N`](https://stellar.expert/explorer/testnet/contract/CAZ3T42SBZS47D4YBNOWIRDOZUR3MDELWRR2EQFKN2LFNXMCZWFAUJ4N)
- party payer: [`GB6C45SZYSRHGTXPK75ZZ2HLWULZ2UJPG554MDAZN2SP6KEYTSIRXCTT`](https://stellar.expert/explorer/testnet/account/GB6C45SZYSRHGTXPK75ZZ2HLWULZ2UJPG554MDAZN2SP6KEYTSIRXCTT)
- party alice: [`GCXPGWHVZIVMUYWF7LQHETXUFKGL5ISX6LZLI3OCZHCTD4L4BHLCCW2M`](https://stellar.expert/explorer/testnet/account/GCXPGWHVZIVMUYWF7LQHETXUFKGL5ISX6LZLI3OCZHCTD4L4BHLCCW2M)
- party bob: [`GAEOJJUOKOFYAW2S6AZAZTJT6XMDRLA4RPSE65JV2FX6IACV3EM7TAVX`](https://stellar.expert/explorer/testnet/account/GAEOJJUOKOFYAW2S6AZAZTJT6XMDRLA4RPSE65JV2FX6IACV3EM7TAVX)
- party carol: [`GALED2XEJJ62UCPW5CNOGPJTTPKRGDZVYQK7JHGYVWNPELONZWV6MJ7S`](https://stellar.expert/explorer/testnet/account/GALED2XEJJ62UCPW5CNOGPJTTPKRGDZVYQK7JHGYVWNPELONZWV6MJ7S)
- setup tx: [`7cd0e1bad27e9015cf6832132abe7988605386bcbda9edd9b9efcbb1c3c773fa`](https://stellar.expert/explorer/testnet/tx/7cd0e1bad27e9015cf6832132abe7988605386bcbda9edd9b9efcbb1c3c773fa)
- control tx: [`8f80b0af515981de148557d614933d6e6f87194bd164a1bf455b8cb2a67686c6`](https://stellar.expert/explorer/testnet/tx/8f80b0af515981de148557d614933d6e6f87194bd164a1bf455b8cb2a67686c6)
- every point: before distribute: FUNDS_STUCK
- distribute: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- final balances: payer 0, alice 0, bob 0, carol 0, contract 100

### clawback bob

- issuer: [`GAONTODEENLZWD6VAGDJFYBT5K6LLYQYEO7ILJELCWJ6XEJRRPZNDHPB`](https://stellar.expert/explorer/testnet/account/GAONTODEENLZWD6VAGDJFYBT5K6LLYQYEO7ILJELCWJ6XEJRRPZNDHPB)
- asset contract: [`CBRCKVPD7XERYZUR3EB6MNPUQIXN3OUUZK5AST57DWSONVAW4B4A7OWA`](https://stellar.expert/explorer/testnet/contract/CBRCKVPD7XERYZUR3EB6MNPUQIXN3OUUZK5AST57DWSONVAW4B4A7OWA)
- contract under test: [`CBJCBFUHXZ25S7CU4LYRMDLOHW7IA6XXLVAFKFY6XMGMFJTLP4Y5BRL5`](https://stellar.expert/explorer/testnet/contract/CBJCBFUHXZ25S7CU4LYRMDLOHW7IA6XXLVAFKFY6XMGMFJTLP4Y5BRL5)
- party payer: [`GDLFK7XSWFV6LKEI3LORUKLC2K65PWBJ3JEK7HUT5VQZZJNOUCMSGCFS`](https://stellar.expert/explorer/testnet/account/GDLFK7XSWFV6LKEI3LORUKLC2K65PWBJ3JEK7HUT5VQZZJNOUCMSGCFS)
- party alice: [`GDZZYVHUJM3IGQKVHMOHVKA4GVE76KGSUVY2YRAX5QZH443BH7Z45HCB`](https://stellar.expert/explorer/testnet/account/GDZZYVHUJM3IGQKVHMOHVKA4GVE76KGSUVY2YRAX5QZH443BH7Z45HCB)
- party bob: [`GDPRDGASRNFWMAO4UIH5D6SLXKV3USPB65MGJCMBNU3HDM6IMWEW7HP4`](https://stellar.expert/explorer/testnet/account/GDPRDGASRNFWMAO4UIH5D6SLXKV3USPB65MGJCMBNU3HDM6IMWEW7HP4)
- party carol: [`GCWQAGPU2J7X463ECHT5IXSFXNXA3BHED3SB5YHKCQW5J775SUV4FZPB`](https://stellar.expert/explorer/testnet/account/GCWQAGPU2J7X463ECHT5IXSFXNXA3BHED3SB5YHKCQW5J775SUV4FZPB)
- setup tx: [`99f7045e1546aba7b45ff642dd48ad4e399943dd180523b36bfe68a4becb0895`](https://stellar.expert/explorer/testnet/tx/99f7045e1546aba7b45ff642dd48ad4e399943dd180523b36bfe68a4becb0895)
- no control applied: the target held no tokens at any tested point, so there was nothing to claw back
- distribute: ok tx [`ede5cce70a0c585887d7959c8aaaa24f8ded84573c35d19bcd951ccf79730644`](https://stellar.expert/explorer/testnet/tx/ede5cce70a0c585887d7959c8aaaa24f8ded84573c35d19bcd951ccf79730644)
- final balances: payer 0, alice 50, bob 30, carol 20, contract 0

### freeze carol

- issuer: [`GAZGOK6ABB4MHHPWKKQCJLVSDJEV3YJXWAL7HWKEQDPK5C4A6DIKO23R`](https://stellar.expert/explorer/testnet/account/GAZGOK6ABB4MHHPWKKQCJLVSDJEV3YJXWAL7HWKEQDPK5C4A6DIKO23R)
- asset contract: [`CC2CEXBZVTFGCSO6PR2ZZQBBCLU663GMEVKQMOLCR5JAF6PTHQYS6GJP`](https://stellar.expert/explorer/testnet/contract/CC2CEXBZVTFGCSO6PR2ZZQBBCLU663GMEVKQMOLCR5JAF6PTHQYS6GJP)
- contract under test: [`CATANMVFS6ADBPHTF4LDEATDWGD63RQTEUQYPN2K54O6AGR5JBYMQ3M6`](https://stellar.expert/explorer/testnet/contract/CATANMVFS6ADBPHTF4LDEATDWGD63RQTEUQYPN2K54O6AGR5JBYMQ3M6)
- party payer: [`GBO7JMYS7RNZBUG3HH7CFOL3KNVJC5OVXMCY2ISGAIMRBLAZRQY6QUMI`](https://stellar.expert/explorer/testnet/account/GBO7JMYS7RNZBUG3HH7CFOL3KNVJC5OVXMCY2ISGAIMRBLAZRQY6QUMI)
- party alice: [`GDD35DTAPK2XIF6S7ESOPZDJIWJPSJCJBV6BMYA5M3O7HNNHUAJUR24W`](https://stellar.expert/explorer/testnet/account/GDD35DTAPK2XIF6S7ESOPZDJIWJPSJCJBV6BMYA5M3O7HNNHUAJUR24W)
- party bob: [`GBIZHTW4QCOL3I2J7CAQWPTDJXZ5C7ZPXFMZMVQJLQAUFOBK4F7TADAS`](https://stellar.expert/explorer/testnet/account/GBIZHTW4QCOL3I2J7CAQWPTDJXZ5C7ZPXFMZMVQJLQAUFOBK4F7TADAS)
- party carol: [`GBWMGHWUJPH5XS5FGMM5HBQGAH3DOZY4EBXYBBUFISG7TG4KI7HACQBX`](https://stellar.expert/explorer/testnet/account/GBWMGHWUJPH5XS5FGMM5HBQGAH3DOZY4EBXYBBUFISG7TG4KI7HACQBX)
- setup tx: [`bbd9bc124348bee9138ddf16ff489faab568768e3d0bc85e0dcf04aba14c627f`](https://stellar.expert/explorer/testnet/tx/bbd9bc124348bee9138ddf16ff489faab568768e3d0bc85e0dcf04aba14c627f)
- control tx: [`0619c90ec7ab24c1922b5f23ba5cfe9ca7b21c40d214c2a8269a8f1184c98418`](https://stellar.expert/explorer/testnet/tx/0619c90ec7ab24c1922b5f23ba5cfe9ca7b21c40d214c2a8269a8f1184c98418)
- every point: before distribute: FUNDS_STUCK
- distribute: FAILED, asset contract BalanceDeauthorizedError (#11): balance is deauthorized (failed in simulation, no transaction)
- final balances: payer 0, alice 0, bob 0, carol 0, contract 100

### clawback carol

- issuer: [`GAZ7TWVRVF5NJRDRN2FNY33SNQ2I245PAD7BOO6S5S5CJOICFKUM4YJN`](https://stellar.expert/explorer/testnet/account/GAZ7TWVRVF5NJRDRN2FNY33SNQ2I245PAD7BOO6S5S5CJOICFKUM4YJN)
- asset contract: [`CDFABZJQHUC7AXO7U6TA3IKBPCSOZM54QWTUYJWEDOFZVPKFZAZQ3A7M`](https://stellar.expert/explorer/testnet/contract/CDFABZJQHUC7AXO7U6TA3IKBPCSOZM54QWTUYJWEDOFZVPKFZAZQ3A7M)
- contract under test: [`CCOZPE4W4HL3WHOGE7KVBQ5QQD3Z46EEBUWLOPBP7GSURHAQ25RONAIY`](https://stellar.expert/explorer/testnet/contract/CCOZPE4W4HL3WHOGE7KVBQ5QQD3Z46EEBUWLOPBP7GSURHAQ25RONAIY)
- party payer: [`GCR6LLLDRYCDR3WBFHBEUCXGZHSXQZ4P56AL5LVA32KLJKFKUUZKUEXE`](https://stellar.expert/explorer/testnet/account/GCR6LLLDRYCDR3WBFHBEUCXGZHSXQZ4P56AL5LVA32KLJKFKUUZKUEXE)
- party alice: [`GDWZKRWKEANWE6DOO5V7IBDJWW3THVHS3DEF4VIGJMTC2JCOL4LHZYDI`](https://stellar.expert/explorer/testnet/account/GDWZKRWKEANWE6DOO5V7IBDJWW3THVHS3DEF4VIGJMTC2JCOL4LHZYDI)
- party bob: [`GAGJWRDRXKRYSH2FPB6ZJ5Y4MJ45LSRKAYEGJSNSSAR35MALV2MLMTD7`](https://stellar.expert/explorer/testnet/account/GAGJWRDRXKRYSH2FPB6ZJ5Y4MJ45LSRKAYEGJSNSSAR35MALV2MLMTD7)
- party carol: [`GBQ4SBFIJSCSXY3AHJGDRIRIXXDWMLT5FWH2GMR5QI2YVVARJXE7HV6M`](https://stellar.expert/explorer/testnet/account/GBQ4SBFIJSCSXY3AHJGDRIRIXXDWMLT5FWH2GMR5QI2YVVARJXE7HV6M)
- setup tx: [`272f63064c17e72288023c96cadad87337a533604c7181f010a607ec6b4006fd`](https://stellar.expert/explorer/testnet/tx/272f63064c17e72288023c96cadad87337a533604c7181f010a607ec6b4006fd)
- no control applied: the target held no tokens at any tested point, so there was nothing to claw back
- distribute: ok tx [`d58e62c491f1268f082399c47d039cda6c5e0b76aa0590be23062fdd82eab6ab`](https://stellar.expert/explorer/testnet/tx/d58e62c491f1268f082399c47d039cda6c5e0b76aa0590be23062fdd82eab6ab)
- final balances: payer 0, alice 50, bob 30, carol 20, contract 0

