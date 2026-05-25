import * as React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
  TextInput,
  Platform,
  Modal,
  Pressable,
} from "react-native";
const { useEffect, useRef, useState } = React;
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import {
  getGroupMembers,
  addMemberToGroup,
  removeMemberFromGroup,
  makeAdmin,
  removeAdmin,
  leaveGroup,
  updateGroupInfo,
  deleteGroup,
  isCurrentUserAdmin,
  type GroupMember,
} from "../../services/groupDMConservation";
import * as Contacts from "expo-contacts";
import { importContactsFromFirebase } from "../../services/contactService";
import { auth } from "../../config/firebase";
import Avatar from "../../components/Avatar";

type AppContact = { _id: string; user: string; phone: string };
type ToastType = "success" | "error" | "info";

export default function GroupDetailScreen() {
  const router = useRouter();
  const { conversationId, otherUserName } = useLocalSearchParams<{
    conversationId?: string;
    otherUserName?: string;
  }>();
  const groupId = conversationId || "";
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(otherUserName || "Group");
  const [pickerVisible, setPickerVisible] = useState(false);
  const [mapVisible, setMapVisible] = useState(false);
  const [availableContacts, setAvailableContacts] = useState<AppContact[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerSelections, setPickerSelections] = useState<
    Record<string, boolean>
  >({});
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<ToastType>("info");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    load();
  }, [groupId]);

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

  const load = async () => {
    if (!groupId) return;
    setLoading(true);
    try {
      const list = await getGroupMembers(groupId);
      setMembers(list);
      setIsAdmin(await isCurrentUserAdmin(groupId));
    } catch (err) {
      console.warn("load group", err);
      showToast("Unable to load group", "error");
    } finally {
      setLoading(false);
    }
  };

  const openPicker = async () => {
    if (!isAdmin) return;
    setPickerVisible(true);
    setPickerLoading(true);

    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== "granted") throw new Error("Contacts permission denied");

      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.PhoneNumbers],
      });
      const numbers = data
        .flatMap((contact) => contact.phoneNumbers || [])
        .map((phone) => (phone.number || "").replace(/\D/g, ""))
        .filter((value) => value.length > 0);

      if (!numbers.length) {
        setAvailableContacts([]);
        showToast("No contacts found", "info");
        return;
      }

      const imported = await importContactsFromFirebase(numbers);
      const existingMemberIds = new Set(members.map((member) => member.uid));
      setAvailableContacts(
        imported.filter((contact) => !existingMemberIds.has(contact._id)),
      );
      setPickerSelections({});
      if (!imported.length) {
        showToast("No matching users in contacts", "info");
      }
    } catch (err: any) {
      console.warn("openPicker", err);
      showToast(err.message || "Unable to open contacts", "error");
    } finally {
      setPickerLoading(false);
    }
  };

  const togglePickerSelection = (id: string) => {
    setPickerSelections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleConfirmAdd = async () => {
    const selectedIds = Object.keys(pickerSelections).filter(
      (key) => pickerSelections[key],
    );
    if (!selectedIds.length) {
      showToast("Select at least one contact", "info");
      return;
    }

    setPickerLoading(true);
    try {
      for (const uid of selectedIds) {
        await addMemberToGroup(groupId, uid);
      }
      showToast("Member(s) added", "success");
      setPickerVisible(false);
      setPickerSelections({});
      load();
    } catch (err: any) {
      console.warn("confirm add", err);
      showToast(err.message || "Failed to add member(s)", "error");
    } finally {
      setPickerLoading(false);
    }
  };

  const handleRemove = async (uid: string) => {
    Alert.alert("Remove member", "Confirm removing this member?", [
      { text: "Cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            await removeMemberFromGroup(groupId, uid);
            showToast("Member removed", "success");
            load();
          } catch (err: any) {
            console.warn("remove member", err);
            showToast(err.message || "Failed to remove member", "error");
          }
        },
      },
    ]);
  };

  const handlePromote = async (uid: string) => {
    try {
      await makeAdmin(groupId, uid);
      showToast("Member promoted to admin", "success");
      load();
    } catch (err: any) {
      console.warn("promote", err);
      showToast(err.message || "Unable to promote member", "error");
    }
  };

  const handleDemote = async (uid: string) => {
    try {
      await removeAdmin(groupId, uid);
      showToast("Admin privileges removed", "success");
      load();
    } catch (err: any) {
      console.warn("demote", err);
      showToast(err.message || "Unable to remove admin", "error");
    }
  };

  const handleLeave = () => {
    Alert.alert("Leave group", "Are you sure you want to leave?", [
      { text: "Cancel" },
      {
        text: "Leave",
        style: "destructive",
        onPress: async () => {
          try {
            await leaveGroup(groupId);
            showToast("You left the group", "success");
            router.back();
          } catch (err: any) {
            console.warn("leave group", err);
            showToast(err.message || "Failed to leave group", "error");
          }
        },
      },
    ]);
  };

  const handleDelete = () => {
    Alert.alert("Delete group", "This will delete the group for everyone", [
      { text: "Cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteGroup(groupId);
            showToast("Group deleted", "success");
            router.back();
          } catch (err: any) {
            console.warn("delete group", err);
            showToast(err.message || "Failed to delete group", "error");
          }
        },
      },
    ]);
  };

  const saveName = async () => {
    try {
      await updateGroupInfo(groupId, { name });
      setEditingName(false);
      showToast("Group updated", "success");
      load();
    } catch (err: any) {
      console.warn("save name", err);
      showToast(err.message || "Unable to update group", "error");
    }
  };

  const filteredContacts = availableContacts.filter(
    (contact) =>
      contact.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.phone.includes(searchQuery),
  );

  const renderMember = ({ item }: { item: GroupMember }) => {
    const isMe = item.uid === auth.currentUser?.uid;
    return (
      <View style={styles.memberRow}>
        <Avatar name={item.username || "U"} size="md" style={styles.memberAvatar} />
        <View style={{ flex: 1 }}>
          <Text style={styles.memberName}>{item.username}</Text>
          <Text style={styles.memberPhone}>{item.phone}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          {item.isCreator ? (
            <Text style={styles.role}>Creator</Text>
          ) : item.isAdmin ? (
            <Text style={styles.role}>Admin</Text>
          ) : (
            <Text style={styles.roleMuted}>Member</Text>
          )}
          {isAdmin && !isMe && (
            <View style={styles.memberActionsRow}>
              {item.isAdmin ? (
                <TouchableOpacity
                  onPress={() => handleDemote(item.uid)}
                  style={styles.memberActionBtn}
                >
                  <Text style={styles.memberActionText}>Demote</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={() => handlePromote(item.uid)}
                  style={styles.memberActionBtn}
                >
                  <Text style={styles.memberActionText}>Promote</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => handleRemove(item.uid)}
                style={[styles.memberActionBtn, styles.removeActionBtn]}
              >
                <Text style={[styles.memberActionText, styles.removeActionText]}>Remove</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  if (!groupId) {
    return (
      <View style={styles.center}>
        <Text>No group selected</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007bff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.topBarButton}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Group Info</Text>
        <TouchableOpacity onPress={() => setMapVisible(true)} style={styles.topBarButton}>
          <MaterialIcons name="location-on" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.groupCard}>
        <View style={styles.groupAvatarWrapper}>
          <Avatar name={name} size="lg" />
        </View>
        {editingName ? (
          <TextInput
            value={name}
            onChangeText={setName}
            style={styles.groupNameInput}
            placeholder="Group name"
            placeholderTextColor="#999"
            autoFocus
          />
        ) : (
          <Text style={styles.groupName}>{name}</Text>
        )}
        <Text style={styles.groupMeta}>{members.length} members</Text>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.actionCard} onPress={openPicker}>
          <MaterialIcons name="person-add" size={22} color="#10714a" />
          <Text style={styles.actionLabel}>Add</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionCard}>
          <MaterialIcons name="volume-off" size={22} color="#10714a" />
          <Text style={styles.actionLabel}>Mute</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionCard} onPress={() => setMapVisible(true)}>
          <MaterialIcons name="my-location" size={22} color="#10714a" />
          <Text style={styles.actionLabel}>Location</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>MEMBERS</Text>
      </View>

      <FlatList
        data={members}
        keyExtractor={(m) => m.uid}
        renderItem={renderMember}
        contentContainerStyle={styles.memberList}
      />

      <View style={styles.footerButtons}>
        <TouchableOpacity style={styles.leaveButton} onPress={handleLeave}>
          <Text style={styles.leaveButtonText}>Leave Group</Text>
        </TouchableOpacity>
        {isAdmin && (
          <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
            <Text style={styles.deleteButtonText}>Delete Group</Text>
          </TouchableOpacity>
        )}
      </View>

      <Modal visible={pickerVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add group members</Text>
              <TouchableOpacity onPress={() => setPickerVisible(false)}>
                <MaterialIcons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search contacts"
              placeholderTextColor="#999"
              style={styles.searchInput}
            />
            {pickerLoading ? (
              <ActivityIndicator style={{ marginTop: 16 }} color="#007bff" />
            ) : filteredContacts.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>
                  No contacts available to add
                </Text>
              </View>
            ) : (
              <FlatList
                data={filteredContacts}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => {
                  const selected = !!pickerSelections[item._id];
                  return (
                    <Pressable
                      onPress={() => togglePickerSelection(item._id)}
                      style={styles.contactRow}
                    >
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {item.user.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.memberName}>{item.user}</Text>
                        <Text style={styles.memberPhone}>{item.phone}</Text>
                      </View>
                      <MaterialIcons
                        name={
                          selected ? "check-box" : "check-box-outline-blank"
                        }
                        size={24}
                        color={selected ? "#007bff" : "#999"}
                      />
                    </Pressable>
                  );
                }}
                style={styles.contactList}
              />
            )}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setPickerVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSubmit}
                onPress={handleConfirmAdd}
                disabled={pickerLoading}
              >
                <Text style={styles.modalSubmitText}>Add selected</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {toastMessage ? (
        <View
          style={[
            styles.toast,
            toastType === "error"
              ? styles.toastError
              : toastType === "success"
                ? styles.toastSuccess
                : styles.toastInfo,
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
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  topBar: {
    marginTop: Platform.OS === "ios" ? 44 : 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: "space-between",
    backgroundColor: "#10714a",
  },
  topBarButton: {
    padding: 8,
  },
  topBarTitle: {
    flex: 1,
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  header: {
    marginTop: Platform.OS === "ios" ? 44 : 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f6f6f6",
  },
  title: {
     fontSize: 18,
     fontWeight: "600", 
     marginLeft: 12, 
     flex: 1 },
  input: {
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  controls: { 
    flexDirection: "row", 
    padding: 12,
    alignItems: "center" },

  smallBtn: {
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  smallBtnText: { 
    color: "#333",
    fontWeight: "600" },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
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
  avatarText: {
    color: "#fff",
    fontWeight: "700",
  },

  memberAvatar: {
    marginRight: 12,
  },

  memberName: {
    fontSize: 15,
    fontWeight: "600",
  },

  memberPhone: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },

  role: {
    color: "#10714a",
    fontWeight: "700",
  },

  roleMuted: {
    color: "#777",
  },

  memberActionsRow: {
    flexDirection: "row",
    marginTop: 6,
  },

  memberActionBtn: {
    backgroundColor: "#eef6ff",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },

  memberActionText: {
    color: "#10714a",
    fontWeight: "700",
  },

  removeActionBtn: {
    marginLeft: 8,
  },

  removeActionText: {
    color: "#c0392b",
  },

  groupCard: {
    backgroundColor: "#f9fff9",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    margin: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },

  groupAvatarWrapper: {
    marginBottom: 16,
  },

  groupName: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },

  groupNameInput: {
    width: "100%",
    fontSize: 22,
    fontWeight: "800",
    color: "#111",
    textAlign: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#e3e8ee",
  },

  groupMeta: {
    fontSize: 13,
    color: "#555",
    marginTop: 6,
  },

  actionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginHorizontal: 16,
    marginBottom: 16,
  },

  actionCard: {
    width: "48%",
    backgroundColor: "#eef7f1",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },

  actionLabel: {
    marginTop: 6,
    color: "#10714a",
    fontWeight: "700",
  },

  sectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },

  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1,
    color: "#555",
  },

  memberList: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },

  footerButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 24,
  },

  leaveButton: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d2d2d2",
    paddingVertical: 14,
    alignItems: "center",
    marginRight: 10,
  },

  leaveButtonText: {
    color: "#333",
    fontWeight: "700",
  },

  deleteButton: {
    flex: 1,
    backgroundColor: "#c0392b",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },

  deleteButtonText: {
    color: "#fff",
    fontWeight: "700",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.33)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    maxHeight: "75%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111" },

  searchInput: {
    backgroundColor: "#f5f5f5",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: { color: "#666" },
  contactList: { marginBottom: 12 },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  modalCancel: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    marginRight: 8,
    borderRadius: 10,
    backgroundColor: "#f5f5f5",
  },
  modalCancelText: { color: "#333", fontWeight: "700" },
  modalSubmit: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: "#007bff",
  },
  modalSubmitText: { color: "#fff", fontWeight: "700" },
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
  toastText: {
     color: "#fff",
     fontWeight: "600",
     textAlign: "center"
     },

  toastError: {
     backgroundColor: "#cc3333"
     },
     
  toastSuccess: { 
    backgroundColor: "#2e7d32"
   },
  toastInfo: { backgroundColor: "#333" },
});
