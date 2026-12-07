import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Package,
  Sparkles,
  RefreshCw,
  Mic,
  Square,
  Star,
  Ban,
  RotateCcw,
  Trash2,
  Plus,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import {
  fetchFullOrderHistory,
  cancelSubOrder,
  requestSubOrderReturn,
  submitCustomerReview,
  fetchSmartCloset,
  addClosetItem,
  deleteClosetItem,
  getTradeInQuote,
  submitTradeIn,
  fetchMyTradeIns,
} from '../../services/api.js';
import { formatPKR } from '../../utils/formatters.js';
import './BuyerHubModal.css';

export const BuyerHubModal = ({
  isOpen,
  initialTab = 'orders',
  onClose,
  allProducts = [],
  onAddToCart,
  onOpenTcsTracking,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [orders, setOrders] = useState([]);
  const [closetItems, setClosetItems] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [tradeIns, setTradeIns] = useState([]);
  const [loading, setLoading] = useState(false);

  // Order Action States
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelCategory, setCancelCategory] = useState('Delivery Timeline');
  const [cancelReason, setCancelReason] = useState('');

  const [returnTarget, setReturnTarget] = useState(null);
  const [returnCategory, setReturnCategory] = useState('Defective Hardware');
  const [returnReason, setReturnReason] = useState('');

  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewType, setReviewType] = useState('text');
  const [audioDataUrl, setAudioDataUrl] = useState('');
  const [audioDurationSec, setAudioDurationSec] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recStartRef = useRef(0);

  // Closet Add Form
  const [newClosetTitle, setNewClosetTitle] = useState('');
  const [newClosetCategory, setNewClosetCategory] = useState('Electronic Accessories');
  const [newClosetPrice, setNewClosetPrice] = useState('');

  // Trade-In Form
  const [tradeTitle, setTradeTitle] = useState('');
  const [tradeCategory, setTradeCategory] = useState('Electronic Accessories');
  const [tradeOriginalPrice, setTradeOriginalPrice] = useState('');
  const [tradeCondition, setTradeCondition] = useState('Good');
  const [tradeMonths, setTradeMonths] = useState('6');
  const [tradeDefects, setTradeDefects] = useState('');
  const [tradeUpgradeId, setTradeUpgradeId] = useState('');
  const [liveQuote, setLiveQuote] = useState(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const loadHubData = async () => {
    setLoading(true);
    try {
      const [ordersRes, closetRes, tradeRes] = await Promise.allSettled([
        fetchFullOrderHistory(),
        fetchSmartCloset(),
        fetchMyTradeIns(),
      ]);
      if (ordersRes.status === 'fulfilled') setOrders(ordersRes.value || []);
      if (closetRes.status === 'fulfilled') {
        setClosetItems(closetRes.value?.closetItems || []);
        setSuggestions(closetRes.value?.suggestions || []);
      }
      if (tradeRes.status === 'fulfilled') {
        setTradeIns(tradeRes.value?.tradeIns || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadHubData();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      onToast?.('Microphone recording unavailable in this browser; enter transcript below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recStartRef.current = Date.now();
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          setAudioDataUrl(String(reader.result || ''));
          setAudioDurationSec(Math.max(1, Math.round((Date.now() - recStartRef.current) / 1000)));
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setReviewType('audio');
    } catch {
      onToast?.('Microphone permission denied.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSubmitCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget || !cancelReason.trim()) return;
    await cancelSubOrder(cancelTarget._id, {
      reasonCategory: cancelCategory,
      reason: cancelReason.trim(),
    });
    setCancelTarget(null);
    setCancelReason('');
    await loadHubData();
    onToast?.('Order cancelled & reason logged.');
  };

  const handleSubmitReturn = async (e) => {
    e.preventDefault();
    if (!returnTarget || !returnReason.trim()) return;
    await requestSubOrderReturn(returnTarget._id, {
      reasonCategory: returnCategory,
      reason: returnReason.trim(),
    });
    setReturnTarget(null);
    setReturnReason('');
    await loadHubData();
    onToast?.('Return request submitted.');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget || !reviewComment.trim()) return;
    const item = reviewTarget.items?.[0];
    const prodId = item?.productId?._id || item?.productId;
    if (!prodId) return;
    const res = await submitCustomerReview({
      productId: prodId,
      subOrderId: reviewTarget._id,
      rating: reviewRating,
      comment: reviewComment.trim(),
      reviewType,
      audioUrl: reviewType === 'audio' ? audioDataUrl : '',
      audioDurationSec: reviewType === 'audio' ? audioDurationSec : 0,
      transcript: reviewType === 'audio' ? reviewComment.trim() : '',
    });
    setReviewTarget(null);
    setReviewComment('');
    setAudioDataUrl('');
    setAudioDurationSec(0);
    onToast?.(
      `Review submitted! AI Emotion: ${res?.aiAnalysis?.emotionTag || 'Analyzed'}`
    );
  };

  const handleAddCloset = async (e) => {
    e.preventDefault();
    if (!newClosetTitle.trim()) return;
    await addClosetItem({
      title: newClosetTitle.trim(),
      category: newClosetCategory,
      purchasePrice: Number(newClosetPrice) || 0,
    });
    setNewClosetTitle('');
    setNewClosetPrice('');
    await loadHubData();
    onToast?.('Added to Smart Closet.');
  };

  const handleGetQuote = async () => {
    if (!tradeTitle.trim() || !tradeOriginalPrice) return;
    const res = await getTradeInQuote({
      itemTitle: tradeTitle.trim(),
      category: tradeCategory,
      originalPrice: Number(tradeOriginalPrice),
      condition: tradeCondition,
      monthsUsed: Number(tradeMonths || 0),
      defectsNote: tradeDefects,
      upgradeTargetProductId: tradeUpgradeId || null,
    });
    setLiveQuote(res?.quote || null);
  };

  const handleSubmitTradeIn = async (e) => {
    e.preventDefault();
    if (!tradeTitle.trim() || !tradeOriginalPrice) return;
    await submitTradeIn({
      itemTitle: tradeTitle.trim(),
      category: tradeCategory,
      originalPrice: Number(tradeOriginalPrice),
      condition: tradeCondition,
      monthsUsed: Number(tradeMonths || 0),
      defectsNote: tradeDefects,
      upgradeTargetProductId: tradeUpgradeId || null,
    });
    setTradeTitle('');
    setTradeOriginalPrice('');
    setTradeDefects('');
    setLiveQuote(null);
    await loadHubData();
    onToast?.('AI Trade-In & Upgrade request submitted!');
  };

  return (
    <div className="buyer-hub__backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="buyer-hub" onClick={(e) => e.stopPropagation()}>
        <div className="buyer-hub__header">
          <div>
            <h2>Buyer Intelligence Hub</h2>
            <p>Order History &amp; Status Reports, Smart Closet AI &amp; Real-Time Trade-In Valuation</p>
          </div>
          <button type="button" className="buyer-hub__close" onClick={onClose} aria-label="Close Buyer Hub">
            <X size={18} />
          </button>
        </div>

        <div className="buyer-hub__tabs">
          <button
            type="button"
            className={`buyer-hub__tab ${activeTab === 'orders' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <Package size={15} />
            <span>Orders &amp; Reviews ({orders.length})</span>
          </button>
          <button
            type="button"
            className={`buyer-hub__tab ${activeTab === 'closet' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('closet')}
          >
            <Sparkles size={15} />
            <span>Smart Closet ({closetItems.length})</span>
          </button>
          <button
            type="button"
            className={`buyer-hub__tab ${activeTab === 'tradein' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('tradein')}
          >
            <RefreshCw size={15} />
            <span>AI Trade &amp; Upgrade ({tradeIns.length})</span>
          </button>
        </div>

        <div className="buyer-hub__body">
          {loading && <p className="buyer-hub__loading">Syncing live MongoDB records...</p>}

          {activeTab === 'orders' && (
            <div className="buyer-hub__section">
              {orders.length === 0 ? (
                <p className="buyer-hub__empty">No orders placed yet. Checkout any product to see live status reports here.</p>
              ) : (
                orders.map((order) => (
                  <div key={order._id} className="hub-order-card">
                    <div className="hub-order-card__top">
                      <div>
                        <strong>{order.orderNumber}</strong>
                        <span> · {order.paymentMethod} · {order.overallStatus}</span>
                      </div>
                      <strong className="tabular-nums">{formatPKR(order.totalAmount)}</strong>
                    </div>

                    {(order.subOrderIds || []).map((sub) => (
                      <div key={sub._id} className="hub-suborder">
                        <div className="hub-suborder__head">
                          <div className="hub-suborder__title-group">
                            <strong>{sub.trackingNumber}</strong> · {sub.sellerName} ·{' '}
                            <span className="hub-status-pill">{sub.status}</span>
                            {(sub.tcsConsignmentNumber || sub.tcsReverseCn) && (
                              <button
                                type="button"
                                className="hub-tcs-cn-btn"
                                onClick={() =>
                                  onOpenTcsTracking?.(sub.tcsReverseCn || sub.tcsConsignmentNumber)
                                }
                              >
                                <Truck size={12} />
                                <span>
                                  TCS CN: {sub.tcsReverseCn || sub.tcsConsignmentNumber}
                                </span>
                              </button>
                            )}
                          </div>
                          <span className="tabular-nums">{formatPKR(sub.subtotal)}</span>
                        </div>

                        <div className="hub-suborder__items">
                          {(sub.items || []).map((it, idx) => (
                            <span key={idx}>{it.quantity}× {it.title}</span>
                          ))}
                        </div>

                        {sub.cancellationReason && (
                          <p className="hub-reason-note is-cancel">
                            Cancelled ({sub.cancellationCategory}): {sub.cancellationReason}
                          </p>
                        )}
                        {sub.returnRequested && (
                          <p className="hub-reason-note is-return">
                            Return ({sub.returnStatus}): {sub.returnReason}
                          </p>
                        )}

                        <div className="hub-suborder__actions">
                          {['Pending', 'Packed'].includes(sub.status) && (
                            <button
                              type="button"
                              className="hub-btn hub-btn--warn"
                              onClick={() => setCancelTarget(sub)}
                            >
                              <Ban size={13} /> Cancel Order
                            </button>
                          )}
                          {sub.status === 'Delivered' && !sub.returnRequested && (
                            <button
                              type="button"
                              className="hub-btn hub-btn--warn"
                              onClick={() => setReturnTarget(sub)}
                            >
                              <RotateCcw size={13} /> Request Return
                            </button>
                          )}
                          {sub.status !== 'Cancelled' && (
                            <button
                              type="button"
                              className="hub-btn hub-btn--primary"
                              onClick={() => setReviewTarget(sub)}
                            >
                              <Mic size={13} /> Write / Record Review
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}

              {cancelTarget && (
                <form className="hub-inline-form" onSubmit={handleSubmitCancel}>
                  <h4>Cancel {cancelTarget.trackingNumber}</h4>
                  <select value={cancelCategory} onChange={(e) => setCancelCategory(e.target.value)}>
                    <option value="Delivery Timeline">Delivery Timeline</option>
                    <option value="Found Better Price">Found Better Price</option>
                    <option value="Ordered by Mistake">Ordered by Mistake</option>
                    <option value="Changed Mind">Changed Mind</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Reason for cancellation..."
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    required
                  />
                  <div className="hub-inline-form__actions">
                    <button type="button" className="hub-btn" onClick={() => setCancelTarget(null)}>Back</button>
                    <button type="submit" className="hub-btn hub-btn--warn">Confirm Cancel</button>
                  </div>
                </form>
              )}

              {returnTarget && (
                <form className="hub-inline-form" onSubmit={handleSubmitReturn}>
                  <h4>Request Return for {returnTarget.trackingNumber}</h4>
                  <select value={returnCategory} onChange={(e) => setReturnCategory(e.target.value)}>
                    <option value="Defective Hardware">Defective Hardware</option>
                    <option value="Damaged in Transit">Damaged in Transit</option>
                    <option value="Wrong Item Delivered">Wrong Item Delivered</option>
                    <option value="Quality Mismatch">Quality Mismatch</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Describe return reason..."
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value)}
                    required
                  />
                  <div className="hub-inline-form__actions">
                    <button type="button" className="hub-btn" onClick={() => setReturnTarget(null)}>Back</button>
                    <button type="submit" className="hub-btn hub-btn--warn">Submit Return</button>
                  </div>
                </form>
              )}

              {reviewTarget && (
                <form className="hub-inline-form" onSubmit={handleSubmitReview}>
                  <h4>AI Emotion Text or Audio Review ({reviewTarget.trackingNumber})</h4>
                  <div className="hub-review-controls">
                    <label>
                      Rating:
                      <select value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))}>
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n} value={n}>{n} Stars</option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      className={`hub-btn ${isRecording ? 'hub-btn--warn' : ''}`}
                      onClick={isRecording ? stopRecording : startRecording}
                    >
                      {isRecording ? <Square size={13} /> : <Mic size={13} />}
                      <span>{isRecording ? 'Stop Recording' : 'Record Audio Review'}</span>
                    </button>
                    {audioDataUrl && (
                      <span className="hub-audio-ready">Audio captured ({audioDurationSec}s)</span>
                    )}
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Write your review or audio transcript for AI emotion analysis..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    required
                  />
                  <div className="hub-inline-form__actions">
                    <button type="button" className="hub-btn" onClick={() => setReviewTarget(null)}>Cancel</button>
                    <button type="submit" className="hub-btn hub-btn--primary">
                      <Star size={13} /> Submit Review
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {activeTab === 'closet' && (
            <div className="buyer-hub__section">
              <form className="hub-inline-form" onSubmit={handleAddCloset}>
                <h4>Add Owned Product to Smart Closet</h4>
                <div className="hub-form-row">
                  <input
                    type="text"
                    placeholder="Item name (e.g. Leather Jacket)"
                    value={newClosetTitle}
                    onChange={(e) => setNewClosetTitle(e.target.value)}
                    required
                  />
                  <input
                    type="text"
                    placeholder="Category"
                    value={newClosetCategory}
                    onChange={(e) => setNewClosetCategory(e.target.value)}
                  />
                  <input
                    type="number"
                    placeholder="Price (PKR)"
                    value={newClosetPrice}
                    onChange={(e) => setNewClosetPrice(e.target.value)}
                  />
                  <button type="submit" className="hub-btn hub-btn--primary">
                    <Plus size={13} /> Add
                  </button>
                </div>
              </form>

              <div className="hub-closet-grid">
                {closetItems.map((item) => (
                  <div key={item._id} className="hub-closet-card">
                    <div className="hub-closet-card__top">
                      <strong>{item.title}</strong>
                      <button
                        type="button"
                        className="hub-icon-del"
                        onClick={async () => {
                          await deleteClosetItem(item._id);
                          await loadHubData();
                        }}
                        aria-label="Remove closet item"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <span className="hub-closet-meta">{item.category} · {item.condition} · {formatPKR(item.purchasePrice)}</span>
                    {item.aiCareTip && <p className="hub-care-tip">{item.aiCareTip}</p>}
                  </div>
                ))}
              </div>

              {suggestions.length > 0 && (
                <div className="hub-suggestions-box">
                  <h4>AI Smart Closet Upgrade &amp; Complementary Suggestions</h4>
                  <div className="hub-closet-grid">
                    {suggestions.slice(0, 4).map((prod) => (
                      <div key={prod._id} className="hub-closet-card">
                        <strong>{prod.title}</strong>
                        <span className="hub-closet-meta">{prod.suggestionReason} · {formatPKR(prod.price)}</span>
                        {onAddToCart && (
                          <button
                            type="button"
                            className="hub-btn hub-btn--primary"
                            onClick={() => onAddToCart({ ...prod, id: prod._id, image: prod.imageUrl }, 1)}
                          >
                            <ShoppingCart size={13} /> Add Suggested
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'tradein' && (
            <div className="buyer-hub__section">
              <form className="hub-inline-form" onSubmit={handleSubmitTradeIn}>
                <h4>Real-Time AI Product Trade-In &amp; Upgrade Valuation</h4>
                <div className="hub-form-grid">
                  <input
                    type="text"
                    placeholder="Item you want to trade in"
                    value={tradeTitle}
                    onChange={(e) => setTradeTitle(e.target.value)}
                    required
                  />
                  <select value={tradeCategory} onChange={(e) => setTradeCategory(e.target.value)}>
                    <option value="Electronic Accessories">Electronic Accessories</option>
                    <option value="Electronic Devices">Electronic Devices</option>
                    <option value="Leather Goods">Leather Goods</option>
                    <option value="Home & Lifestyle">Home &amp; Lifestyle</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    placeholder="Original Price (PKR)"
                    value={tradeOriginalPrice}
                    onChange={(e) => setTradeOriginalPrice(e.target.value)}
                    required
                  />
                  <select value={tradeCondition} onChange={(e) => setTradeCondition(e.target.value)}>
                    <option value="Mint">Mint Condition</option>
                    <option value="Good">Good Condition</option>
                    <option value="Fair">Fair Condition</option>
                    <option value="Needs Repair">Needs Repair</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    placeholder="Months Used"
                    value={tradeMonths}
                    onChange={(e) => setTradeMonths(e.target.value)}
                  />
                  <select value={tradeUpgradeId} onChange={(e) => setTradeUpgradeId(e.target.value)}>
                    <option value="">-- Optional: Upgrade Target Product --</option>
                    {allProducts.map((p) => (
                      <option key={p.id || p._id} value={p.id || p._id}>
                        {p.title} ({formatPKR(p.price)})
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Condition / defect notes (optional)"
                  value={tradeDefects}
                  onChange={(e) => setTradeDefects(e.target.value)}
                />

                {liveQuote && (
                  <div className="hub-quote-box">
                    <strong>AI Estimated Trade Value: {formatPKR(liveQuote.aiEstimatedValue)}</strong>
                    <span>Confidence: {liveQuote.valuationConfidence}% · {liveQuote.valuationBreakdown}</span>
                    {liveQuote.upgradeTargetProduct && (
                      <span>
                        Net Payable after Trade for {liveQuote.upgradeTargetProduct.title}:{' '}
                        <strong>{formatPKR(liveQuote.netPayableAfterTrade)}</strong>
                      </span>
                    )}
                  </div>
                )}

                <div className="hub-inline-form__actions">
                  <button type="button" className="hub-btn" onClick={handleGetQuote}>
                    Calculate AI Quote
                  </button>
                  <button type="submit" className="hub-btn hub-btn--primary">
                    Submit Trade-In Request
                  </button>
                </div>
              </form>

              {tradeIns.length > 0 && (
                <div className="hub-closet-grid">
                  {tradeIns.map((ti) => (
                    <div key={ti._id} className="hub-closet-card">
                      <strong>{ti.itemTitle} → {ti.upgradeTargetTitle || 'Store Credit'}</strong>
                      <span className="hub-closet-meta">
                        AI Value: {formatPKR(ti.aiEstimatedValue)} · Status: {ti.status}
                      </span>
                      <p className="hub-care-tip">{ti.valuationBreakdown}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
