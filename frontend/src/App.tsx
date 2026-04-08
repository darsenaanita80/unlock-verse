import { useEffect, useRef, useState } from 'react';
import { Lock, Sparkles, Coins, RotateCcw, ArrowRight, Image as ImageIcon } from 'lucide-react';
import { Asset, Horizon, Networks, Operation, TransactionBuilder } from '@stellar/stellar-sdk';
import freighterApi from '@stellar/freighter-api';

type Thought = {
  title: string;
  body: string;
  note: string;
  accent: string;
};

type FreighterAddressResponse = {
  address?: string;
  error?: string;
};

const { isConnected, isAllowed, requestAccess, getAddress, signTransaction } = freighterApi;
const horizonServer = new Horizon.Server('https://horizon-testnet.stellar.org');
const PAYMENT_DESTINATION = 'GCXSYYPM33S3V7HMZXX5NOXW663UB25RHHMOYKGGUCHRXHAV6EWWP5IQ';

const thoughts: Thought[] = [
  {
    title: 'Small actions matter',
    body: 'Tiny steps taken consistently unlock more progress than one loud burst of effort.',
    note: 'Momentum wins when it is repeated.',
    accent: 'from-cyan-400 via-sky-500 to-indigo-500',
  },
  {
    title: 'Clarity creates speed',
    body: 'A clean next move is often more valuable than a perfect long-term plan.',
    note: 'Move with a simple direction first.',
    accent: 'from-amber-300 via-orange-400 to-rose-500',
  },
  {
    title: 'Build for the reveal',
    body: 'The best gated experiences feel worth the wait because the payoff is immediate and memorable.',
    note: 'Delight is part of the product.',
    accent: 'from-emerald-300 via-teal-400 to-cyan-500',
  },
];

function pickThought(index: number) {
  return thoughts[index % thoughts.length];
}

function formatAddress(address: string) {
  return `${address.slice(0, 5)}...${address.slice(-4)}`;
}

async function readWalletAddress() {
  const response = (await getAddress()) as string | FreighterAddressResponse;
  if (typeof response === 'string') {
    return response;
  }

  return response?.address ?? null;
}

async function signWithFreighter(txXdr: string, walletAddress: string) {
  let signedResult: unknown;

  try {
    signedResult = await signTransaction(txXdr, {
      networkPassphrase: Networks.TESTNET,
      address: walletAddress,
    });
  } catch {
    signedResult = await signTransaction(txXdr, { network: 'TESTNET' });
  }

  if (signedResult && typeof signedResult === 'object' && 'error' in signedResult && signedResult.error) {
    throw new Error(`Freighter signing failed: ${String(signedResult.error)}`);
  }

  const signedXdr =
    signedResult && typeof signedResult === 'object'
      ? (signedResult as { signedTxXdr?: string; signedTx?: string }).signedTxXdr ??
        (signedResult as { signedTxXdr?: string; signedTx?: string }).signedTx
      : signedResult;

  if (typeof signedXdr !== 'string' || signedXdr.length === 0) {
    throw new Error('Transaction signing was rejected. Unlock Freighter and approve the payment.');
  }

  return signedXdr;
}

function App() {
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [revealCount, setRevealCount] = useState(0);
  const [status, setStatus] = useState('Connect Freighter to unlock a featured thought.');
  const [thought, setThought] = useState<Thought | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    void syncWallet();

    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  async function syncWallet() {
    try {
      const connected = await isConnected();
      if (!connected?.isConnected) {
        return;
      }

      const allowed = await isAllowed();
      if (!allowed?.isAllowed) {
        return;
      }

      const address = await readWalletAddress();
      if (address) {
        setWalletAddress(address);
        setStatus('Freighter connected. Confirm the payment to unlock a featured thought.');
      }
    } catch (error) {
      console.error('Failed to sync Freighter:', error);
    }
  }

  async function connectWallet() {
    if (isConnecting) {
      return;
    }

    setIsConnecting(true);

    try {
      const connected = await isConnected();
      if (!connected?.isConnected) {
        window.open('https://www.freighter.app/', '_blank');
        setStatus('Install or enable Freighter to continue.');
        return;
      }

      const access = await requestAccess();
      if (access && typeof access === 'object' && 'error' in access && access.error) {
        setStatus('Freighter access was declined.');
        return;
      }

      const address = await readWalletAddress();
      if (!address) {
        throw new Error('Freighter did not return an account.');
      }

      setWalletAddress(address);
      setStatus('Freighter connected. Confirm the payment to unlock a featured thought.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to connect Freighter.';
      setStatus(message);
    } finally {
      setIsConnecting(false);
    }
  }

  async function handlePay() {
    if (isPaying) {
      return;
    }

    if (!walletAddress) {
      await connectWallet();
      return;
    }

    const confirmed = window.confirm('Confirm paying 2 XLM to unlock this content?');
    if (!confirmed) {
      setStatus('Payment cancelled before submission.');
      return;
    }

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }

    setIsPaying(true);
    setStatus('Submitting the 2 XLM payment on-chain...');

    try {
      const nextThoughtIndex = revealCount;
      const sourceAccount = await horizonServer.loadAccount(walletAddress);
      const paymentTx = new TransactionBuilder(sourceAccount, {
        fee: '100',
        networkPassphrase: Networks.TESTNET,
      })
        .addOperation(
          Operation.payment({
            destination: PAYMENT_DESTINATION,
            asset: Asset.native(),
            amount: '2',
          }),
        )
        .setTimeout(30)
        .build();

      const signedXdr = await signWithFreighter(paymentTx.toXDR(), walletAddress);
      const signedTx = TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET);
      const submitted = await horizonServer.submitTransaction(signedTx);

      setTxHash(submitted.hash);

      timeoutRef.current = window.setTimeout(() => {
        const nextThought = pickThought(nextThoughtIndex);
        setThought(nextThought);
        setIsUnlocked(true);
        setIsPaying(false);
        setRevealCount((count) => count + 1);
        setStatus('Payment confirmed on-chain. The featured thought is unlocked.');
      }, 900);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Payment submission failed.';
      setStatus(message);
      setIsPaying(false);
    }
  }

  function relock() {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }

    setIsPaying(false);
    setIsUnlocked(false);
    setThought(null);
    setTxHash(null);
    setStatus(walletAddress ? 'Locked again. Confirm the payment to unlock another thought.' : 'Connect Freighter to unlock a featured thought.');
  }

  const activeThought = thought ?? thoughts[0];

  return (
    <div className="shell">
      <div className="aurora aurora-left" aria-hidden="true" />
      <div className="aurora aurora-right" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <main className="frame">
        <header className="topbar">
          <div className="brand">
            <div className="brand-mark">
              <Sparkles size={18} />
            </div>
            <div>
              <p className="brand-title">Unlock Verse</p>
              <p className="brand-subtitle">Pay-to-unlock content demo</p>
            </div>
          </div>

          <div className="topbar-actions">
            {walletAddress ? (
              <div className="wallet-chip">
                <Lock size={15} />
                {formatAddress(walletAddress)}
              </div>
            ) : null}

            <button className="ghost-button" type="button" onClick={() => void connectWallet()} disabled={isConnecting}>
              <Sparkles size={15} />
              {isConnecting ? 'Connecting...' : walletAddress ? 'Switch Wallet' : 'Connect Freighter'}
            </button>

            <div className="status-pill">
              <Lock size={15} />
              {status}
            </div>
          </div>
        </header>

        <section className="hero panel">
          <div className="hero-copy">
            <p className="eyebrow">
              <Coins size={14} />
              Pay 2 XLM to unlock
            </p>
            <h1>Reveal a featured thought after payment.</h1>
            <p className="lead">
              The content stays hidden until the pay action completes. After that, the app selects one thought from a small
              set and shows it as the unlocked result.
            </p>

            <div className="thought-strip">
              {thoughts.map((item) => (
                <span key={item.title} className="thought-chip">
                  {item.title}
                </span>
              ))}
            </div>

            <div className="actions">
              <button className="primary-button" type="button" onClick={() => void handlePay()} disabled={isPaying}>
                <ArrowRight size={16} />
                {isPaying ? 'Paying...' : isUnlocked ? 'Pay 2 XLM again' : 'Pay 2 XLM to unlock'}
              </button>
              <button className="ghost-button" type="button" onClick={relock}>
                <RotateCcw size={16} />
                Reset lock
              </button>
            </div>
          </div>

          <div className={`preview panel ${isUnlocked ? 'unlocked' : ''}`}>
            <div className="preview-top">
              <div>
                <p className="mini-label">Hidden content</p>
                <h2>{isUnlocked ? thought?.title : 'Locked preview'}</h2>
              </div>
              <div className={`price-tag ${isUnlocked ? 'ready' : ''}`}>{isUnlocked ? 'Unlocked' : '2 XLM'}</div>
            </div>

            {!isUnlocked ? (
              <div className="locked-state">
                <div className="lock-orb">
                  <Lock size={28} />
                </div>
                <p>Payment reveals one thought from the private set.</p>
                <div className="image-card image-card-locked">
                  <ImageIcon size={18} />
                  Secret image reveal
                </div>
              </div>
            ) : (
              <div className="revealed-state">
                <div className={`image-card image-card-open ${activeThought.accent}`}>
                  <div className="image-orb image-orb-a" />
                  <div className="image-orb image-orb-b" />
                  <div className="image-orb image-orb-c" />
                  <div className="image-caption">
                    <ImageIcon size={18} />
                    Unlocked visual
                  </div>
                </div>

                <div className="thought-card">
                  <p className="mini-label">Featured thought #{revealCount}</p>
                  <blockquote>{thought?.body}</blockquote>
                  <p className="thought-note">{thought?.note}</p>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="footer-grid">
          <div className="info-card panel">
            <p className="mini-label">How it works</p>
            <p>
              The pay button builds and signs a real testnet payment with Freighter, sends it on-chain, and then unlocks the
              featured content after the transaction succeeds.
            </p>
          </div>

          <div className="info-card panel accent-card">
            <p className="mini-label">Unlocked state</p>
            <p>
              Use the reset button to relock the content and unlock another featured thought on the next payment.
            </p>
            {txHash ? (
              <a className="tx-link" href={`https://stellar.expert/explorer/testnet/tx/${txHash}`} target="_blank" rel="noreferrer">
                View transaction
              </a>
            ) : null}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;