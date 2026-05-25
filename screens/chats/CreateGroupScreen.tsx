import * as React from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    FlatList,
    StyleSheet,
    ActivityIndicator,
    Alert,
    Platform,
    StatusBar,
} from "react-native";
const { useEffect, useRef, useState } = React;
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import * as Contacts from "expo-contacts";
import { auth } from "../../config/firebase";
import { createGroup } from "../../services/groupDMConservation";
import { importContactsFromFirebase } from "../../services/contactService";

type AppContact = { _id: string; user: string; phone: string };
type ToastType = "success" | "error" | "info";

export default function CreateGroupScreen() {
    const router = useRouter();
    const [name, setName] = useState("");
    const [iconURL, setIconURL] = useState("");
    const [contacts, setContacts] = useState<AppContact[]>([]);
    const [selected, setSelected] = useState<Record<string, boolean>>({});
    const [loading, setLoading] = useState(false);
    const [toastMessage, setToastMessage] = useState("");
    const [toastType, setToastType] = useState<ToastType>("info");
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        loadContacts();
    }, []);

    const showToast = (message: string, type: ToastType = "info") => {
        setToastMessage(message);
        setToastType(type);

        if (toastTimer.current) {
            clearTimeout(toastTimer.current);
        }

        toastTimer.current = setTimeout(() => {
            setToastMessage("");
            toastTimer.current = null;
        }, 3000);
    };

    const loadContacts = async () => {
        setLoading(true);
        try {
            const { status } = await Contacts.requestPermissionsAsync();
            if (status !== "granted") throw new Error("Contacts permission denied");

            const { data } = await Contacts.getContactsAsync({
                fields: [Contacts.Fields.PhoneNumbers],
            });
            const numbers = data
                .flatMap((contact) => contact.phoneNumbers || [])
                .map((phone) => (phone.number || "").replace(/\D/g, ""))
                .filter((number) => number.length > 0);

            if (!numbers.length) {
                setContacts([]);
                showToast("No contacts found on device", "info");
                return;
            }

            const imported = await importContactsFromFirebase(numbers);
            setContacts(imported);
        } catch (err: any) {
            console.warn("loadContacts", err);
            showToast(err.message || "Unable to load contacts", "error");
        } finally {
            setLoading(false);
        }
    };

    const toggleSelect = (id: string) => {
        setSelected((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const handleCreate = async () => {
        if (!name.trim()) {
            return showToast("Please enter a group name", "error");
        }

        const memberUids = Object.keys(selected).filter((uid) => selected[uid]);
        setLoading(true);

        try {
            const groupId = await createGroup(
                name.trim(),
                memberUids,
                iconURL.trim(),
            );
            router.push(
                `/chat-detail?conversationId=${groupId}&otherUserName=${encodeURIComponent(
                    name.trim(),
                )}&members=${encodeURIComponent(JSON.stringify([...(memberUids || []), auth.currentUser?.uid]))}`,
            );
        } catch (err: any) {
            console.error("createGroup", err);
            showToast(err.message || "Failed to create group", "error");
        } finally {
            setLoading(false);
        }
    };

    const renderContact = ({ item }: { item: AppContact }) => {
        const isSelected = !!selected[item._id];
        return (
            <TouchableOpacity
                style={styles.contactItem}
                onPress={() => toggleSelect(item._id)}
            >
                <View style={[styles.avatar, isSelected && styles.avatarSelected]}>
                    <Text style={styles.avatarText}>
                        {item.user.charAt(0).toUpperCase()}
                    </Text>
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{item.user}</Text>
                    <Text style={styles.phone}>{item.phone}</Text>
                </View>
                <MaterialIcons
                    name={isSelected ? "check-box" : "check-box-outline-blank"}
                    size={24}
                    color={isSelected ? "#007bff" : "#999"}
                />
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#e8faf0" />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <MaterialIcons name="arrow-back" size={24} color="#10714a" />
                </TouchableOpacity>
                <View>
                  <Text style={styles.title}>Create Group</Text>
                  <Text style={styles.subtitle}>Build your group with contacts</Text>
                </View>
                <View style={{ width: 24 }} />
            </View>

            <View style={styles.form}>
                <Text style={styles.label}>Group name</Text>
                <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="e.g. Family chat"
                    style={styles.input}
                />

                <Text style={styles.label}>Icon (optional URL)</Text>
                <TextInput
                    value={iconURL}
                    onChangeText={setIconURL}
                    placeholder="https://..."
                    style={styles.input}
                />

                <Text style={[styles.label, { marginTop: 10 }]}>Select members</Text>
                {loading ? (
                    <ActivityIndicator style={{ marginTop: 8 }} color="#007bff" />
                ) : contacts.length === 0 ? (
                    <Text style={styles.empty}>No contacts available</Text>
                ) : (
                    <FlatList
                        data={contacts}
                        keyExtractor={(item) => item._id}
                        renderItem={renderContact}
                        style={{ maxHeight: 320 }}
                    />
                )}

                <TouchableOpacity
                    style={styles.createBtn}
                    onPress={handleCreate}
                    activeOpacity={0.8}
                    disabled={loading}
                >
                    <Text style={styles.createText}>
                        {loading ? "Creating..." : "Create Group"}
                    </Text>
                </TouchableOpacity>
            </View>

            {toastMessage ? (
                <View
                    style={[
                        styles.toast,
                        toastType === "error" ? styles.toastError : styles.toastInfo,
                    ]}
                >
                    <Text style={styles.toastText}>{toastMessage}</Text>
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#fff" },
    header: {
        marginTop: Platform.OS === "ios" ? 44 : 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    title: { fontSize: 18, fontWeight: "600" },
    subtitle: { fontSize: 13, color: "#64748b", marginTop: 2 },
    form: {
        padding: 16,
        backgroundColor: "#fff",
        borderRadius: 24,
        margin: 16,
        shadowColor: "#000",
        shadowOpacity: 0.08,
        shadowRadius: 18,
        elevation: 4,
    },
    label: { fontSize: 13, color: "#334155", marginBottom: 6, fontWeight: "600" },
    input: {
        backgroundColor: "#f2faf5",
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginBottom: 12,
        color: "#0f172a",
    },
    contactItem: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: "#edf2f7",
        backgroundColor: "#f9fffb",
        borderRadius: 16,
        marginBottom: 10,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#007bff",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
    },
    avatarSelected: { backgroundColor: "#005ec2" },
    avatarText: { color: "#fff", fontWeight: "700" },
    name: { fontSize: 15, fontWeight: "600" },
    phone: { fontSize: 12, color: "#666" },
    createBtn: {
        marginTop: 14,
        backgroundColor: "#10714a",
        paddingVertical: 14,
        borderRadius: 14,
        alignItems: "center",
    },
    createText: { color: "#fff", fontWeight: "700", fontSize: 16 },
    empty: { color: "#666", marginTop: 6 },
    toast: {
        position: "absolute",
        left: 16,
        right: 16,
        bottom: 22,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        shadowColor: "#000",
        shadowOpacity: 0.12,
        shadowRadius: 10,
        elevation: 4,
    },
    toastText: { color: "#fff", fontWeight: "600", textAlign: "center" },
    toastError: { backgroundColor: "#cc3333" },
    toastInfo: { backgroundColor: "#333" },
});
