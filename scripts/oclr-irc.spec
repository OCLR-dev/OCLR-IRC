%global _build_id_links none
%global debug_package %{nil}
# Keep the bundled Electron binaries byte-for-byte intact.
%global __os_install_post %{nil}

Name:           oclr-irc
Version:        %{oclr_version}
Release:        1
Summary:        OCLR referee desktop IRC client
License:        MIT
URL:            https://github.com/OCLR-dev/OCLR-IRC
ExclusiveArch:  x86_64
# RPM also scans ELF dependencies. These may be loaded dynamically.
Requires:       libasound.so.2()(64bit)
Requires:       libgbm.so.1()(64bit)
Requires:       libgtk-3.so.0()(64bit)
Requires:       libnotify.so.4()(64bit)
Requires:       libnss3.so()(64bit)
Requires:       xdg-utils

%description
Desktop IRC client for OCLR referees.

%install
install -d "%{buildroot}/opt/oclr-irc" "%{buildroot}%{_bindir}"
cp -a "%{_sourcedir}/app/." "%{buildroot}/opt/oclr-irc/"
chmod 4755 "%{buildroot}/opt/oclr-irc/chrome-sandbox"
ln -s /opt/oclr-irc/oclr-irc "%{buildroot}%{_bindir}/oclr-irc"
install -Dm644 "%{_sourcedir}/oclr-irc.desktop" "%{buildroot}%{_datadir}/applications/oclr-irc.desktop"
install -Dm644 "%{_sourcedir}/oclr-irc.png" "%{buildroot}%{_datadir}/icons/hicolor/256x256/apps/oclr-irc.png"
install -d "%{buildroot}%{_licensedir}/%{name}"
mv "%{buildroot}/opt/oclr-irc/OCLR-LICENSE.txt" "%{buildroot}%{_licensedir}/%{name}/LICENSE"

%post
if command -v update-desktop-database >/dev/null; then
    update-desktop-database "%{_datadir}/applications" || :
fi

%postun
if command -v update-desktop-database >/dev/null; then
    update-desktop-database "%{_datadir}/applications" || :
fi

%files
%defattr(-,root,root,-)
%license %{_licensedir}/%{name}/LICENSE
/opt/oclr-irc
%{_bindir}/oclr-irc
%{_datadir}/applications/oclr-irc.desktop
%{_datadir}/icons/hicolor/256x256/apps/oclr-irc.png
