# Which real assets on Stellar can be frozen or clawed back

Read from mainnet Horizon on 24 December 2026. Flags can change, and a flag says what an
issuer is able to do, not that it will. "Contracts" is Horizon's `num_contracts`, the number of
contracts with a balance entry for the asset. The domain is the one the issuing account declares.

| Asset | Issuer's domain | Freeze | Clawback | Holders | Contracts | Check it |
| --- | --- | --- | --- | ---: | ---: | --- |
| USDC | circle.com | yes | no | 2,648,366 | 47,691 | [Horizon](https://horizon.stellar.org/assets?asset_code=USDC&asset_issuer=GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN) |
| EURC | circle.com | yes | no | 63,240 | 162 | [Horizon](https://horizon.stellar.org/assets?asset_code=EURC&asset_issuer=GDHU6WRG4IEQXM5NZ4BMPKOXHW76MZM4Y2IEMFDVXBSDP6SJY4ITNPP2) |
| PYUSD | token-metadata.paxos.com | yes | yes | 11,911 | 97 | [Horizon](https://horizon.stellar.org/assets?asset_code=PYUSD&asset_issuer=GDQE7IXJ4HUHV6RQHIUPRJSEZE4DRS5WY577O2FY6YQ5LVWZ7JZTU2V5) |
| USDY | ondo.finance | yes | yes | 3,474 | 60 | [Horizon](https://horizon.stellar.org/assets?asset_code=USDY&asset_issuer=GAJMPX5NBOG6TQFPQGRABJEEB2YE7RFRLUKJDZAZGAD5GFX4J7TADAZ6) |
| BENJI | www.franklintempleton.com | yes | yes | 1,417 | 0 | [Horizon](https://horizon.stellar.org/assets?asset_code=BENJI&asset_issuer=GBHNGLLIE3KWGKCHIKMHJ5HVZHYIK7WTBE4QF5PLAKL4CJGSEU7HZIW5) |
| USTRY | etherfuse.com | yes | yes | 1,207 | 81 | [Horizon](https://horizon.stellar.org/assets?asset_code=USTRY&asset_issuer=GCRYUGD5NVARGXT56XEZI5CIFCQETYHAPQQTHO2O3IQZTHDH4LATMYWC) |
| CETES | etherfuse.com | yes | yes | 1,432 | 59 | [Horizon](https://horizon.stellar.org/assets?asset_code=CETES&asset_issuer=GCRYUGD5NVARGXT56XEZI5CIFCQETYHAPQQTHO2O3IQZTHDH4LATMYWC) |
| USDGLO | app.glodollar.org | yes | yes | 677 | 14 | [Horizon](https://horizon.stellar.org/assets?asset_code=USDGLO&asset_issuer=GBBS25EGYQPGEZCGCFBKG4OAGFXU6DSOQBGTHELLJT3HZXZJ34HWS6XV) |
| GYEN | stablecoin.z.com | yes | yes | 2,316 | 3 | [Horizon](https://horizon.stellar.org/assets?asset_code=GYEN&asset_issuer=GDF6VOEGRWLOZ64PQQGKD2IYWA22RLT37GJKS2EJXZHT2VLAGWLC5TOB) |
| AUDD | audd.digital | no | no | 1,556 | 13 | [Horizon](https://horizon.stellar.org/assets?asset_code=AUDD&asset_issuer=GDC7X2MXTYSAKUUGAIQ7J7RPEIM7GXSAIWFYWWH4GLNFECQVJJLB2EEU) |

To check any asset yourself:

```sh
node dist/src/cli.js inspect USDC:GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN
```
