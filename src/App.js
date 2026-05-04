import React, { useState, useEffect, useRef } from "react";

export default function NoteTracker() {
  // --- STATE LƯU ĐƠN HÀNG ---
  const [records, setRecords] = useState(() => {
    const savedData = localStorage.getItem("dailyRecords");
    if (!savedData) return {};
    const parsedData = JSON.parse(savedData);
    const migratedData = {};
    Object.keys(parsedData).forEach((date) => {
      migratedData[date] = parsedData[date].map((item, index) => {
        if (typeof item === "string") {
          return { id: Date.now() + index, location: "lẻ", note: item };
        }
        let loc = item.location;
        if (loc.toLowerCase() === "tiệm lẻ" || loc === "lẻ") loc = "lẻ";
        if (loc.toLowerCase() === "tiệm 1" || loc === "1") loc = "T1";
        if (loc.toLowerCase() === "tiệm 2" || loc === "2") loc = "V2";
        let updatedNote = item.note.replace(/light/g, "lig");
        return { ...item, location: loc, note: updatedNote };
      });
    });
    return migratedData;
  });

  // --- STATE LƯU BẢNG GIÁ ---
  const [prices, setPrices] = useState(() => {
    const savedPrices = localStorage.getItem("itemPrices");
    if (savedPrices) {
      let parsed = JSON.parse(savedPrices);
      if (parsed.xanh !== undefined && parsed.tiem1 === undefined) {
        parsed = { tiem1: { ...parsed }, chung: { ...parsed } };
      }
      if (
        parsed.tiem1 &&
        parsed.tiem1.light !== undefined &&
        parsed.tiem1.lig === undefined
      ) {
        parsed.tiem1.lig = parsed.tiem1.light;
        parsed.chung.lig = parsed.chung.light;
      }
      return parsed;
    }
    const defaultPrices = { trang: 0, xanh: 0, do: 0, bam: 0, lig: 0, the: 0 };
    return { tiem1: { ...defaultPrices }, chung: { ...defaultPrices } };
  });

  const [inputValue, setInputValue] = useState("");
  const [expandedDates, setExpandedDates] = useState({});
  const [editingItem, setEditingItem] = useState(null);
  const [showPriceSettings, setShowPriceSettings] = useState(false);
  const [priceTab, setPriceTab] = useState("tiem1");

  const inputRef = useRef(null);
  const todayStr = `${new Date().getDate()}/${new Date().getMonth() + 1}`;

  useEffect(() => {
    localStorage.setItem("dailyRecords", JSON.stringify(records));
  }, [records]);

  useEffect(() => {
    localStorage.setItem("itemPrices", JSON.stringify(prices));
  }, [prices]);

  const fixedLocations = ["T1", "V2", "lẻ"];
  const colorTags = ["trang", "xanh", "do", "bam", "lig", "the"];
  const showColorTags = /\d+\s*$/.test(inputValue);

  const formatMoney = (amount) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  const getLocationStyle = (loc) => {
    const l = loc.toLowerCase();
    if (l === "t1")
      return {
        bg: "#fff1f2",
        text: "#e11d48",
        border: "#fda4af",
        borderType: "solid",
      };
    if (l === "v2")
      return {
        bg: "#f0f9ff",
        text: "#0284c7",
        border: "#bae6fd",
        borderType: "dashed",
      };
    return {
      bg: "#faf5ff",
      text: "#9333ea",
      border: "#e9d5ff",
      borderType: "dashed",
    };
  };

  const handleLocationTagClick = (loc) => {
    setInputValue(`${loc} - `);
    if (inputRef.current) inputRef.current.focus();
  };

  const handleColorTagClick = (color) => {
    setInputValue((prev) => prev.replace(/\s*$/, "") + color + ", ");
    if (inputRef.current) inputRef.current.focus();
  };

  const handlePriceChange = (tag, value) => {
    const numValue = value.replace(/\D/g, "");
    setPrices((prev) => ({
      ...prev,
      [priceTab]: {
        ...prev[priceTab],
        [tag]: numValue === "" ? 0 : Number(numValue),
      },
    }));
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    let location = "lẻ";
    let noteStr = inputValue.trim().replace(/,\s*$/, "");
    const match = inputValue.match(/^(.*?)(?:-|:)(.*)$/);
    if (match && match[1].trim() && match[2].trim()) {
      location = match[1].trim();
      noteStr = match[2].trim().replace(/,\s*$/, "");
    }
    const newItem = { id: Date.now(), location: location, note: noteStr };
    setRecords((prevRecords) => {
      const currentDayNotes = prevRecords[todayStr] || [];
      return { ...prevRecords, [todayStr]: [...currentDayNotes, newItem] };
    });
    setInputValue("");
  };

  const handleDelete = (date, index) => {
    if (window.confirm("Xóa đơn này nhé?")) {
      setRecords((prevRecords) => {
        const updatedDayNotes = prevRecords[date].filter((_, i) => i !== index);
        if (updatedDayNotes.length === 0) {
          const { [date]: _, ...restRecords } = prevRecords;
          return restRecords;
        }
        return { ...prevRecords, [date]: updatedDayNotes };
      });
    }
  };

  const openEditModal = (date, index) => {
    const item = records[date][index];
    setEditingItem({
      date,
      index,
      location: item.location || "lẻ",
      note: item.note,
    });
  };

  const saveEdit = () => {
    if (!editingItem || !editingItem.note.trim()) return;
    setRecords((prevRecords) => {
      const updatedDayNotes = [...prevRecords[editingItem.date]];
      updatedDayNotes[editingItem.index] = {
        ...updatedDayNotes[editingItem.index],
        location: editingItem.location.trim() || "lẻ",
        note: editingItem.note.trim(),
      };
      return { ...prevRecords, [editingItem.date]: updatedDayNotes };
    });
    setEditingItem(null);
  };

  const calculateTripForRecord = (loc, noteStr) => {
    if (loc.toString().trim().toLowerCase() !== "lẻ") return 1;
    let totalQty = 0;
    const parts = noteStr.split(",");
    parts.forEach((part) => {
      const match = part.trim().match(/^(\d+)\s*(.*)$/);
      if (match) totalQty += parseInt(match[1], 10);
      else if (part.trim() !== "") totalQty += 1;
    });
    if (totalQty === 0) return 0;
    return totalQty <= 10 ? 0.5 : 1;
  };

  const calculateDailySummary = (items) => {
    const summary = {};
    items.forEach((record) => {
      const loc = record.location || "lẻ";
      const noteString = record.note;
      if (!summary[loc]) summary[loc] = { counts: {}, money: 0 };
      const priceList =
        loc.toString().trim().toLowerCase() === "t1"
          ? prices.tiem1
          : prices.chung;
      const parts = noteString.split(",");
      parts.forEach((part) => {
        const match = part.trim().match(/^(\d+)\s*(.*)$/);
        if (match) {
          const quantity = parseInt(match[1], 10);
          const type = match[2].trim().toLowerCase();
          summary[loc].counts[type] =
            (summary[loc].counts[type] || 0) + quantity;
          if (priceList[type]) summary[loc].money += quantity * priceList[type];
        } else if (part.trim() !== "") {
          summary[loc].counts["khác"] = (summary[loc].counts["khác"] || 0) + 1;
        }
      });
    });
    return summary;
  };

  const calculateWeeklyTrips = () => {
    let totalTrips = 0;
    Object.values(records).forEach((dayItems) => {
      dayItems.forEach((item) => {
        totalTrips += calculateTripForRecord(item.location, item.note);
      });
    });
    return totalTrips;
  };

  const handleClearWeek = () => {
    const totalTrips = calculateWeeklyTrips();
    if (totalTrips === 0) {
      alert("Tuần này chưa có đơn hàng nào!");
      return;
    }
    if (
      window.confirm(
        `📦 CHỐT TUẦN & LÀM MỚI 📦\n\n- Tổng số: ${totalTrips} đơn đã giao\n\nChắc chắn XÓA SẠCH sổ?`,
      )
    ) {
      setRecords({});
      setExpandedDates({});
    }
  };

  const toggleExpand = (date) => {
    setExpandedDates((prev) => ({
      ...prev,
      [date]: !(prev[date] !== undefined ? prev[date] : date === todayStr),
    }));
  };

  const sortedDates = Object.keys(records).sort((a, b) => {
    const [dayA, monthA] = a.split("/").map(Number);
    const [dayB, monthB] = b.split("/").map(Number);
    return monthB - monthA || dayB - dayA;
  });

  return (
    <div
      style={{
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        padding: "0 16px 40px 16px",
        maxWidth: "500px",
        margin: "0 auto",
        backgroundColor: "#fdf2f8",
        color: "#1e293b",
        minHeight: "100vh",
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          paddingTop: "12px",
        }}
      >
        <button
          onClick={() => setShowPriceSettings(true)}
          style={{
            background: "none",
            border: "none",
            fontSize: "20px",
            cursor: "pointer",
            padding: "8px",
            borderRadius: "50%",
            backgroundColor: "#fce7f3",
            color: "#e11d48",
          }}
        >
          ⚙️
        </button>
      </div>

      <div
        style={{
          background: "linear-gradient(135deg, #be185d 0%, #f43f5e 100%)",
          padding: "24px",
          borderRadius: "28px",
          marginTop: "12px",
          marginBottom: "30px",
          boxShadow: "0 20px 40px rgba(225, 29, 72, 0.25)",
          color: "#fff",
          position: "relative",
        }}
      >
        <div
          style={{
            fontSize: "13px",
            fontWeight: "600",
            color: "#fbcfe8",
            textTransform: "uppercase",
            letterSpacing: "1.5px",
            marginBottom: "8px",
          }}
        >
          Tổng số tuần này
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "8px",
            marginBottom: "24px",
          }}
        >
          <span
            style={{
              fontSize: "56px",
              fontWeight: "800",
              letterSpacing: "-2px",
              lineHeight: "1",
            }}
          >
            {calculateWeeklyTrips()}
          </span>
          <span
            style={{ fontSize: "16px", fontWeight: "600", color: "#fbcfe8" }}
          >
            đơn
          </span>
        </div>
        <button
          onClick={handleClearWeek}
          style={{
            width: "100%",
            padding: "16px",
            fontSize: "15px",
            backgroundColor: "rgba(255, 255, 255, 0.15)",
            color: "#ffffff",
            border: "1px solid rgba(255, 255, 255, 0.3)",
            borderRadius: "16px",
            cursor: "pointer",
            fontWeight: "600",
          }}
        >
          ✨ Chốt Tuần & Làm Mới
        </button>
      </div>

      <div style={{ marginBottom: "30px", zIndex: 50, position: "relative" }}>
        <form
          onSubmit={handleAddNote}
          style={{ display: "flex", gap: "10px", marginBottom: "12px" }}
        >
          <div style={{ flex: 1, position: "relative" }}>
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="VD: T1 - 10trang, 20xanh"
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "16px 20px",
                fontSize: "16px",
                borderRadius: "18px",
                border: "1px solid #fbcfe8",
                outline: "none",
              }}
            />
            {showColorTags && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 8px)",
                  left: 0,
                  right: 0,
                  backgroundColor: "#ffffff",
                  borderRadius: "16px",
                  padding: "16px",
                  boxShadow: "0 10px 30px rgba(225, 29, 72, 0.15)",
                  border: "1px solid #fce7f3",
                  zIndex: 100,
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                {colorTags.map((tag, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleColorTagClick(tag);
                    }}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "12px",
                      backgroundColor: "#ffe4e6",
                      color: "#be185d",
                      border: "none",
                      fontSize: "14px",
                      fontWeight: "700",
                    }}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="submit"
            style={{
              padding: "0 24px",
              backgroundColor: "#e11d48",
              color: "#ffffff",
              border: "none",
              borderRadius: "18px",
              fontWeight: "700",
              height: "53px",
            }}
          >
            Ghi
          </button>
        </form>
        <div
          className="no-scrollbar"
          style={{ display: "flex", gap: "10px", overflowX: "auto" }}
        >
          {fixedLocations.map((loc, idx) => {
            const styles = getLocationStyle(loc);
            return (
              <button
                key={idx}
                onClick={() => handleLocationTagClick(loc)}
                style={{
                  whiteSpace: "nowrap",
                  padding: "8px 18px",
                  borderRadius: "20px",
                  backgroundColor: styles.bg,
                  color: styles.text,
                  border: `1px solid ${styles.border}`,
                  fontSize: "13px",
                  fontWeight: "800",
                }}
              >
                🏪 {loc}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        {sortedDates.map((date) => {
          const expanded =
            expandedDates[date] !== undefined
              ? expandedDates[date]
              : date === todayStr;
          const summary = calculateDailySummary(records[date]);
          const dailyTrips = records[date].reduce(
            (acc, item) =>
              acc + calculateTripForRecord(item.location, item.note),
            0,
          );

          return (
            <div
              key={date}
              style={{
                marginBottom: "20px",
                backgroundColor: "#ffffff",
                padding: "20px",
                borderRadius: "24px",
                boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
              }}
            >
              <div
                onClick={() => toggleExpand(date)}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  cursor: "pointer",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "19px", fontWeight: "700" }}>
                  {date === todayStr ? "Hôm nay" : `Ngày ${date}`}
                </h3>
                <div
                  style={{ display: "flex", alignItems: "center", gap: "10px" }}
                >
                  <span
                    style={{
                      fontSize: "14px",
                      fontWeight: "700",
                      color: "#be185d",
                      backgroundColor: "#fce7f3",
                      padding: "6px 12px",
                      borderRadius: "10px",
                    }}
                  >
                    {dailyTrips} đơn
                  </span>
                  <span style={{ color: "#94a3b8" }}>
                    {expanded ? "▲" : "▼"}
                  </span>
                </div>
              </div>

              {expanded && (
                <div style={{ marginTop: "20px" }}>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    {records[date].map((item, index) => {
                      const styles = getLocationStyle(item.location);
                      return (
                        <div
                          key={index}
                          style={{
                            backgroundColor: styles.bg,
                            padding: "16px",
                            borderRadius: "16px",
                            border:
                              item.location.toLowerCase() === "t1"
                                ? `2px solid ${styles.border}`
                                : `1px ${styles.borderType} ${styles.border}`,
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                                marginBottom: "4px",
                              }}
                            >
                              <span
                                style={{
                                  color: styles.text,
                                  fontSize: "11px",
                                  fontWeight: "900",
                                  textTransform: "uppercase",
                                }}
                              >
                                {item.location}
                              </span>
                              <span
                                style={{ fontSize: "11px", color: "#94a3b8" }}
                              >
                                (
                                {calculateTripForRecord(
                                  item.location,
                                  item.note,
                                )}{" "}
                                đơn)
                              </span>
                            </div>
                            <div
                              style={{ fontSize: "16px", fontWeight: "600" }}
                            >
                              {item.note}
                            </div>
                          </div>
                          <div
                            style={{
                              display: "flex",
                              gap: "8px",
                              marginLeft: "12px",
                            }}
                          >
                            <button
                              onClick={() => openEditModal(date, index)}
                              style={{
                                background: "#fff",
                                border: "none",
                                width: "32px",
                                height: "32px",
                                borderRadius: "8px",
                              }}
                            >
                              ✎
                            </button>
                            <button
                              onClick={() => handleDelete(date, index)}
                              style={{
                                background: "#fff",
                                color: "red",
                                border: "none",
                                width: "32px",
                                height: "32px",
                                borderRadius: "8px",
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {Object.keys(summary).length > 0 && (
                    <div
                      style={{
                        marginTop: "24px",
                        borderTop: "1px dashed #cbd5e1",
                        paddingTop: "20px",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: "800",
                          color: "#94a3b8",
                          marginBottom: "12px",
                          letterSpacing: "1px",
                        }}
                      >
                        TỔNG KẾT NGÀY
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "10px",
                        }}
                      >
                        {Object.entries(summary).map(([loc, data], idx) => {
                          const styles = getLocationStyle(loc);
                          return (
                            <div
                              key={idx}
                              style={{
                                backgroundColor: styles.bg,
                                border: `1px solid ${styles.border}`,
                                padding: "12px 16px",
                                borderRadius: "14px",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  gap: "12px",
                                  alignItems: "center",
                                  flex: 1,
                                }}
                              >
                                <span
                                  style={{
                                    backgroundColor: styles.text,
                                    color: "#fff",
                                    padding: "2px 8px",
                                    borderRadius: "6px",
                                    fontSize: "10px",
                                    fontWeight: "900",
                                  }}
                                >
                                  {loc}
                                </span>
                                <span
                                  style={{
                                    fontSize: "14px",
                                    fontWeight: "700",
                                    color: "#334155",
                                  }}
                                >
                                  {Object.entries(data.counts)
                                    .map(([t, q]) => `${q}${t}`)
                                    .join(", ")}
                                </span>
                              </div>
                              <div
                                style={{
                                  fontSize: "14px",
                                  fontWeight: "800",
                                  color: styles.text,
                                  marginLeft: "10px",
                                }}
                              >
                                {formatMoney(data.money)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showPriceSettings && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "20px",
          }}
        >
          <div
            style={{
              backgroundColor: "#fff",
              width: "100%",
              maxWidth: "400px",
              borderRadius: "24px",
              padding: "24px",
            }}
          >
            <h3 style={{ margin: "0 0 20px 0" }}>Cài Đặt Giá</h3>
            <div
              style={{
                display: "flex",
                gap: "8px",
                marginBottom: "20px",
                backgroundColor: "#f1f5f9",
                padding: "4px",
                borderRadius: "12px",
              }}
            >
              <button
                onClick={() => setPriceTab("tiem1")}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor:
                    priceTab === "tiem1" ? "#fff" : "transparent",
                  fontWeight: "700",
                }}
              >
                T1
              </button>
              <button
                onClick={() => setPriceTab("chung")}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor:
                    priceTab === "chung" ? "#fff" : "transparent",
                  fontWeight: "700",
                }}
              >
                V2 & lẻ
              </button>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                marginBottom: "24px",
              }}
            >
              {colorTags.map((tag) => (
                <div
                  key={tag}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{ textTransform: "capitalize", fontWeight: "600" }}
                  >
                    {tag}
                  </span>
                  <input
                    type="text"
                    value={
                      prices[priceTab][tag] === 0
                        ? ""
                        : new Intl.NumberFormat("vi-VN").format(
                            prices[priceTab][tag],
                          )
                    }
                    onChange={(e) => handlePriceChange(tag, e.target.value)}
                    style={{
                      width: "120px",
                      padding: "10px",
                      textAlign: "right",
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                    }}
                  />
                </div>
              ))}
            </div>
            <button
              onClick={() => setShowPriceSettings(false)}
              style={{
                width: "100%",
                padding: "14px",
                backgroundColor: "#e11d48",
                color: "#fff",
                border: "none",
                borderRadius: "12px",
                fontWeight: "700",
              }}
            >
              Xong
            </button>
          </div>
        </div>
      )}

      {editingItem && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 1000,
            padding: "20px",
          }}
        >
          <div
            style={{
              backgroundColor: "#fff",
              width: "100%",
              maxWidth: "400px",
              borderRadius: "24px",
              padding: "24px",
            }}
          >
            <h3 style={{ margin: "0 0 20px 0" }}>Sửa đơn</h3>
            <input
              type="text"
              value={editingItem.location}
              onChange={(e) =>
                setEditingItem({ ...editingItem, location: e.target.value })
              }
              style={{
                width: "100%",
                padding: "12px",
                marginBottom: "12px",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                boxSizing: "border-box",
              }}
            />
            <input
              type="text"
              value={editingItem.note}
              onChange={(e) =>
                setEditingItem({ ...editingItem, note: e.target.value })
              }
              style={{
                width: "100%",
                padding: "12px",
                marginBottom: "24px",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                boxSizing: "border-box",
              }}
            />
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => setEditingItem(null)}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#f1f5f9",
                }}
              >
                Hủy
              </button>
              <button
                onClick={saveEdit}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#e11d48",
                  color: "#fff",
                }}
              >
                Lưu
              </button>
            </div>
          </div>
        </div>
      )}
      <style>{`.no-scrollbar::-webkit-scrollbar { display: none; }`}</style>
    </div>
  );
}
