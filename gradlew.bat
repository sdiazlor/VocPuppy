@echo off
setlocal
set "exe=java.exe"
if defined JAVA_HOME set "exe=%JAVA_HOME%\bin\java.exe"
"%exe%" -classpath "%~dp0gradle\wrapper\gradle-wrapper.jar" org.gradle.wrapper.GradleWrapperMain %*
