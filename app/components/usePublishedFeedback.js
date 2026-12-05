"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../../lib/firebase";

export default function usePublishedFeedback() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setLoading(false);
      setError({
        title: "Feedback is temporarily unavailable",
        message: "The Firebase connection has not been configured.",
      });
      return undefined;
    }

    return onSnapshot(
      query(collection(db, "publicFeedback"), orderBy("publishedAt", "desc")),
      (snapshot) => {
        setItems(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
        setError(null);
        setLoading(false);
      },
      (snapshotError) => {
        const permissionDenied = snapshotError.code === "permission-denied";
        if (permissionDenied) {
          console.warn(
            "Firestore denied access to publicFeedback. Check that the latest firestore.rules are deployed to the configured Firebase project.",
          );
        } else {
          console.error("Could not load published feedback:", snapshotError);
        }
        setError({
          title: "Published feedback couldn't be loaded",
          message: permissionDenied
            ? "The site owner needs to check the Firestore rules for the Firebase project connected to this site."
            : "Please try again later.",
        });
        setLoading(false);
      },
    );
  }, []);

  return { items, loading, error };
}
