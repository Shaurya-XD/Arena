#include <cstddef>
#include <memory>

int main() {
    constexpr std::size_t bytes = 32 * 1024 * 1024;
    auto buffer = std::make_unique<unsigned char[]>(bytes);
    volatile unsigned char* pages = buffer.get();

    for (std::size_t offset = 0; offset < bytes; offset += 4096) {
        pages[offset] = 1;
    }
}