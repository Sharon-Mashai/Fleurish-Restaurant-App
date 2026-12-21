
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.brandContainer}>
              <Text style={styles.brandName}>FLEURISH</Text>
              <Text style={styles.brandCaption}>RESTAURANT & DINING</Text>
            </View>

            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/register")}
                style={({ pressed }) => [
                  styles.headerLink,
                  pressed && styles.linkPressed,
                ]}
              >
                <Text style={styles.primaryButtonText}>Create Account</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/login")}
                style={({ pressed }) => [
                  styles.headerLink,
                  pressed && styles.linkPressed,
                ]}
              >
                <Text style={styles.secondaryButtonText}>Sign In</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.intro}>
            <Text style={styles.eyebrow}>WELCOME TO FLEURISH</Text>

            <Text style={styles.heading}>
              Where flavour{"\n"}meets elegance.
            </Text>

            <Text style={styles.description}>
              Discover thoughtfully prepared dishes, beautiful flavours, and
              moments worth sharing.
            </Text>
          </View>

          <View style={styles.hero}>
            <View style={styles.heroTop}>
              <Text style={styles.heroLabel}>A TASTE OF SOMETHING SPECIAL</Text>
              <View style={styles.heroLine} />
            </View>

            <View style={styles.plateArea}>
              <View style={styles.plateOuter}>
                <View style={styles.plateInner}>
                  <View style={styles.plateCenter}>
                    <View style={styles.plateAccent} />
                    <View style={styles.plateLeaf} />
                    <View style={styles.plateDot} />
                  </View>
                </View>
              </View>
              <View style={styles.plateShadow} />
            </View>

            <View style={styles.heroBottom}>
              <Text style={styles.heroBottomText}>
                GOOD FOOD. GOOD MOMENTS.
              </Text>
              <Text style={styles.heroNumber}>01 / 03</Text>
            </View>
          </View>

          <Text style={styles.footer}>A dining experience, made for you.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FAF9F6",
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
  },
  container: {
    width: "100%",
    maxWidth: 1100,
    alignSelf: "center",
    paddingHorizontal: 28,
    paddingTop: 22,
    paddingBottom: 28,
  },
header: {
  minHeight: 64,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  paddingHorizontal: 36,
  marginBottom: 32,
},
  brandContainer: {
    alignItems: "flex-start",
  },
  brandName: {
    fontFamily: "PlayfairDisplay-SemiBold",
    fontSize: 29,
    letterSpacing: 5,
    color: "#171717",
  },
  brandCaption: {
    fontFamily: "Montserrat-Medium",
    fontSize: 9,
    letterSpacing: 2.5,
    color: "#929292",
    marginTop: 4,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
  },
  headerLink: {
    paddingVertical: 10,
    paddingHorizontal: 2,
  },
  intro: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 32,
  },
  eyebrow: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 9,
    letterSpacing: 2,
    color: "#929292",
    marginBottom: 12,
  },
  heading: {
    fontFamily: "PlayfairDisplay-Regular",
    fontSize: 36,
    lineHeight: 44,
    textAlign: "center",
    color: "#171717",
  },
  description: {
    fontFamily: "Montserrat-Regular",
    fontSize: 12,
    lineHeight: 21,
    color: "#77766D",
    textAlign: "center",
    marginTop: 13,
    maxWidth: 310,
  },
  hero: {
    width: "100%",
    maxWidth: 480,
    height: 260,
    alignSelf: "center",
    backgroundColor: "#343A31",
    borderRadius: 5,
    padding: 20,
    overflow: "hidden",
    justifyContent: "space-between",
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroLabel: {
    color: "#E5E1D5",
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 1.6,
  },
  heroLine: {
    width: 32,
    height: 1,
    backgroundColor: "#A9A58F",
  },
  plateArea: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  plateOuter: {
    width: 156,
    height: 156,
    borderRadius: 78,
    backgroundColor: "#E8E3D8",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#C9C3B5",
  },
  plateInner: {
    width: 132,
    height: 132,
    borderRadius: 66,
    borderWidth: 1,
    borderColor: "#B8B2A5",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F4F0E7",
  },
  plateCenter: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: "#D7D6C2",
    alignItems: "center",
    justifyContent: "center",
  },
  plateAccent: {
    width: 42,
    height: 12,
    borderRadius: 12,
    backgroundColor: "#737D5A",
    transform: [{ rotate: "-28deg" }],
  },
  plateLeaf: {
    width: 24,
    height: 9,
    borderRadius: 12,
    backgroundColor: "#A5A77C",
    transform: [{ rotate: "35deg" }],
    marginTop: 4,
  },
  plateDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#B47C54",
    position: "absolute",
    top: 12,
    right: 13,
  },
  plateShadow: {
    position: "absolute",
    bottom: 18,
    width: 120,
    height: 9,
    borderRadius: 50,
    backgroundColor: "#20251F",
    opacity: 0.35,
  },
  heroBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heroBottomText: {
    fontFamily: "Montserrat-Medium",
    fontSize: 8,
    letterSpacing: 1.5,
    color: "#D9D5C9",
  },
  heroNumber: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    color: "#B9B6A9",
  },
  primaryButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
    letterSpacing: 0.3,
    color: "#171717",
  },
  secondaryButtonText: {
    fontFamily: "Montserrat-SemiBold",
    fontSize: 11,
    letterSpacing: 0.3,
    color: "#77766D",
  },
  linkPressed: {
    opacity: 0.5,
  },
  footer: {
    fontFamily: "Montserrat-Regular",
    fontSize: 9,
    color: "#929292",
    textAlign: "center",
    marginTop: 25,
  },
});
