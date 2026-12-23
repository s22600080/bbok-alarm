import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "kr.bbok.ppyok"
    compileSdk = 36

    defaultConfig {
        applicationId = "kr.bbok.ppyok"
        minSdk = 26
        targetSdk = 36
        // 스토어에 올릴 때마다 커져야 한다. 출시 워크플로가 실행 번호를 넣는다.
        versionCode = System.getenv("PPYOK_VERSION_CODE")?.toIntOrNull() ?: 1
        versionName = "0.1.0"
    }

    buildFeatures {
        buildConfig = true
    }

    // 서명 정보는 저장소에 넣지 않는다. ~/.gradle/gradle.properties 또는 환경 변수로 준다.
    val storeFilePath = (findProperty("PPYOK_STORE_FILE") as String?) ?: System.getenv("PPYOK_STORE_FILE")
    signingConfigs {
        if (storeFilePath != null) {
            create("release") {
                storeFile = file(storeFilePath)
                storePassword = (findProperty("PPYOK_STORE_PASSWORD") as String?) ?: System.getenv("PPYOK_STORE_PASSWORD")
                keyAlias = (findProperty("PPYOK_KEY_ALIAS") as String?) ?: System.getenv("PPYOK_KEY_ALIAS")
                keyPassword = (findProperty("PPYOK_KEY_PASSWORD") as String?) ?: System.getenv("PPYOK_KEY_PASSWORD")
            }
        }
    }

    // 서버 주소는 ~/.gradle/gradle.properties의 PPYOK_API_BASE 또는 같은 이름의 환경 변수로 준다.
    val apiBase = (findProperty("PPYOK_API_BASE") as String?) ?: System.getenv("PPYOK_API_BASE")
    // 개인정보처리방침 주소. 주지 않으면 서버 주소 아래의 /privacy.html(서버가 서빙)을 쓴다.
    val privacyUrlOverride = (findProperty("PPYOK_PRIVACY_URL") as String?) ?: System.getenv("PPYOK_PRIVACY_URL")
    val debugBase = apiBase ?: "http://10.0.2.2:8787"
    val releaseBase = apiBase ?: "https://api.invalid"

    buildTypes {
        debug {
            // 에뮬레이터에서 PC의 서버(npm run dev, 포트 8787)에 붙는다.
            buildConfigField("String", "API_BASE_URL", "\"$debugBase\"")
            buildConfigField("String", "PRIVACY_URL", "\"${privacyUrlOverride ?: "$debugBase/privacy.html"}\"")
        }
        release {
            buildConfigField("String", "API_BASE_URL", "\"$releaseBase\"")
            buildConfigField("String", "PRIVACY_URL", "\"${privacyUrlOverride ?: "$releaseBase/privacy.html"}\"")
            signingConfigs.findByName("release")?.let { signingConfig = it }
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
}
