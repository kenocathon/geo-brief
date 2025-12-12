import { useState, useCallback, useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { GiftedChat, IMessage } from "react-native-gifted-chat";
import { Appbar } from "react-native-paper";

export default function ChatScreen() {
  const [messages, setMessages] = useState<IMessage[]>([]);

  useEffect(() => {
    setMessages([
      {
        _id: 1,
        text: "Hey! Ready for today's job briefing.\n\nWhat are you working on?",
        createdAt: new Date(),
        user: { _id: 2, name: "Geo Brief Copilot" },
        quickReplies: {
          type: "radio", // or 'checkbox' if you ever want multi-select
          keepIt: true, // keeps them visible after selection
          values: [
            { title: "Crossing Inspection", value: "crossing_inspection" },
            { title: "Switch Inspection", value: "switch_inspection" },
            { title: "DD Inspection", value: "dd_inspection" },
            { title: "Troubleshooting", value: "troubleshooting" },
            { title: "General Maintenance", value: "general_maintenance" },
            { title: "Other", value: "other" },
          ],
        },
      },
    ]);
  }, []);

  const onSend = useCallback((newMessages: IMessage[] = []) => {
    setMessages((prev) => GiftedChat.append(prev, newMessages));
  }, []);

  const onQuickReply = useCallback(
    (replies: any[]) => {
      const text = replies[0]?.title || "Selected an option";
      const userMsg: IMessage = {
        _id: Date.now().toString(),
        text,
        createdAt: new Date(),
        user: { _id: 1 },
      };
      onSend([userMsg]);
    },
    [onSend]
  );

  return (
    <View style={styles.container}>
      <Appbar.Header>
        <Appbar.Content title="Job Briefing" />
      </Appbar.Header>

      <GiftedChat
        messages={messages}
        onSend={onSend}
        user={{ _id: 1 }}
        onQuickReply={onQuickReply}
        // That's it. GiftedChat handles everything beautifully.
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
});
