extern crate std;

use super::*;
use soroban_sdk::testutils::{Address as _, IssuerFlags, MockAuth, MockAuthInvoke};
use soroban_sdk::{token::StellarAssetClient, vec, IntoVal};

struct World {
    env: Env,
    client: ClaimPayoutClient<'static>,
    asset: StellarAssetClient<'static>,
    alice: Address,
    bob: Address,
}

fn world() -> World {
    let env = Env::default();
    env.mock_all_auths();
    let sac = env.register_stellar_asset_contract_v2(Address::generate(&env));
    sac.issuer().set_flag(IssuerFlags::RevocableFlag);
    sac.issuer().set_flag(IssuerFlags::ClawbackEnabledFlag);
    let (payer, alice, bob) = (
        Address::generate(&env),
        Address::generate(&env),
        Address::generate(&env),
    );
    let id = env.register(
        ClaimPayout,
        (
            sac.address(),
            payer.clone(),
            vec![&env, alice.clone(), bob.clone()],
            vec![&env, 30_i128, 70_i128],
        ),
    );
    let asset = StellarAssetClient::new(&env, &sac.address());
    asset.mint(&payer, &100);
    let client = ClaimPayoutClient::new(&env, &id);
    World {
        env,
        client,
        asset,
        alice,
        bob,
    }
}

fn balance(w: &World, who: &Address) -> i128 {
    token::Client::new(&w.env, &w.asset.address).balance(who)
}

#[test]
fn frozen_recipient_only_blocks_itself_and_keeps_its_share() {
    let w = world();
    w.client.fund();
    w.asset.set_authorized(&w.alice, &false);
    assert!(w.client.try_claim(&w.alice).is_err());
    w.client.claim(&w.bob);
    assert_eq!(balance(&w, &w.bob), 70);
    assert_eq!(balance(&w, &w.client.address), 30);

    w.asset.set_authorized(&w.alice, &true);
    w.client.claim(&w.alice);
    assert_eq!(balance(&w, &w.alice), 30);
}

#[test]
fn clawback_after_claim_does_not_touch_others() {
    let w = world();
    w.client.fund();
    w.client.claim(&w.alice);
    w.asset.clawback(&w.alice, &30);
    w.client.claim(&w.bob);
    assert_eq!((balance(&w, &w.alice), balance(&w, &w.bob)), (0, 70));
}

#[test]
fn clawback_of_contract_balance_leaves_claims_underfunded() {
    let w = world();
    w.client.fund();
    w.asset.clawback(&w.client.address, &100);
    assert!(w.client.try_claim(&w.bob).is_err());
}

#[test]
fn share_can_be_claimed_once() {
    let w = world();
    assert_eq!(w.client.try_claim(&w.alice), Err(Ok(Error::NotFunded)));
    w.client.fund();
    assert_eq!(w.client.try_fund(), Err(Ok(Error::AlreadyFunded)));
    w.client.claim(&w.alice);
    assert_eq!(w.client.try_claim(&w.alice), Err(Ok(Error::NothingToClaim)));
}

#[test]
fn nobody_can_claim_for_another() {
    let w = world();
    w.client.fund();
    w.env.mock_auths(&[MockAuth {
        address: &w.bob,
        invoke: &MockAuthInvoke {
            contract: &w.client.address,
            fn_name: "claim",
            args: (w.alice.clone(),).into_val(&w.env),
            sub_invokes: &[],
        },
    }]);
    assert!(w.client.try_claim(&w.alice).is_err());
    assert_eq!(balance(&w, &w.client.address), 100);
}

#[test]
#[should_panic]
fn rejects_duplicate_recipient() {
    let env = Env::default();
    let a = Address::generate(&env);
    env.register(
        ClaimPayout,
        (
            a.clone(),
            a.clone(),
            vec![&env, a.clone(), a],
            vec![&env, 1_i128, 1_i128],
        ),
    );
}
