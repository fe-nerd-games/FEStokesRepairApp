import '../styles/AIRulesModal.css';

/**
 * Player-facing description of how the computer (CPU) opponent decides its moves.
 * Mirrors the logic in src/utils/ai.ts — keep the two in sync when rules change.
 */
export default function AIRulesModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content ai-rules" onClick={e => e.stopPropagation()}>
        <div className="ai-rules-header">
          <h2>🤖 How the CPU plays</h2>
          <button className="ai-rules-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <p className="ai-rules-intro">
          Each turn the computer takes <strong>one</strong> action and then ends its turn.
          It decides in this order:
        </p>

        <ol className="ai-rules-list">
          <li>
            <strong>Clear a stuck table.</strong> If a full round has passed without any card
            being placed on a stack, the CPU force-closes the least-developed stack as
            <em> unstable</em> (0 points) to free the slots and keep the game moving.
          </li>
          <li>
            <strong>Cash in a finished stack.</strong> If a stack has both a velocity and a
            pressure space and the pair is <em>stable</em>, the CPU closes it for points,
            preferring the stable stack carrying the most stabilizations.
          </li>
          <li>
            <strong>Play the most valuable card.</strong> The CPU scores every legal placement
            and plays the best one:
            <ul>
              <li>Completing a <em>stable</em> velocity–pressure pair scores highest, with extra
                  weight for optimal convergence and pressure robustness.</li>
              <li>Filling an empty velocity or pressure slot is a modest, useful move.</li>
              <li>It avoids placing a space that would only form an <em>unstable</em> pair.</li>
            </ul>
          </li>
          <li>
            <strong>Stabilizations — only when they may help.</strong> A stabilization card is
            played only if it <em>can</em> make a difference on some stack: given that stack's
            fixed mesh and any space already on it, there must be at least one way to fill the
            remaining slots for which the stabilization reaches a stable, optimal, or
            pressure-robust configuration that the same fill could not reach without it. On a
            stack that is already complete this just means a direct, immediate improvement.
            The CPU never dumps a stabilization onto an arbitrary stack as a filler move.
          </li>
          <li>
            <strong>Otherwise, discard.</strong> When no worthwhile play exists (and discarding
            is allowed), the CPU discards — preferring to throw away a stabilization that
            cannot help <em>any</em> stack rather than a card it might still use.
          </li>
        </ol>

        <div className="modal-actions">
          <button onClick={onClose}>Got it</button>
        </div>
      </div>
    </div>
  );
}
